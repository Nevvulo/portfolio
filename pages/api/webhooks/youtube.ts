import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { adminSettings, blogPosts, users } from "@/src/db/schema";
import type { YouTubeSettings } from "@/src/db/types";
import { leaseExpiry, youtubeTopic } from "@/src/lib/youtube-push";

// Disable body parsing - we need the raw body for XML
export const config = {
  api: {
    bodyParser: false,
  },
};

async function getRawBody(req: NextApiRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks);
}

function verifySignature(rawBody: Buffer, signature: string | undefined, secret: string): boolean {
  if (!signature) return false;
  // YouTube sends X-Hub-Signature as "sha1=<hex>"
  const [algo, hash] = signature.split("=");
  if (algo !== "sha1" || !hash) return false;
  const expected = Buffer.from(createHmac("sha1", secret).update(rawBody).digest("hex"));
  const given = Buffer.from(hash);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

// Simple XML parser for YouTube Atom feed
function parseYouTubeAtom(
  xml: string,
): { videoId: string; title: string; channelId: string } | null {
  // Extract video ID
  const videoId = xml.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
  if (!videoId) return null;

  // Extract title
  const titleMatch = xml.match(/<title>([^<]+)<\/title>/);

  // Extract channel ID
  const channelIdMatch = xml.match(/<yt:channelId>([^<]+)<\/yt:channelId>/);

  return {
    videoId,
    title: titleMatch?.[1] || "Untitled Video",
    channelId: channelIdMatch?.[1] || "",
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // GET = the hub verifying a subscription. Only confirm our own channel's
  // feed, and record the granted lease so the admin page can show expiry.
  if (req.method === "GET") {
    const challenge = req.query["hub.challenge"];
    const mode = req.query["hub.mode"];
    const topic = req.query["hub.topic"];
    if (typeof challenge !== "string" || typeof topic !== "string") {
      return res.status(400).json({ error: "Invalid verification request" });
    }

    const settings = await db.query.adminSettings.findFirst();
    const youtube = (settings?.youtube as YouTubeSettings | null) ?? {};
    if (!settings || !youtube.channelId || topic !== youtubeTopic(youtube.channelId)) {
      return res.status(404).json({ error: "Unknown topic" });
    }

    if (mode === "subscribe" || mode === "unsubscribe") {
      const subscriptionExpiresAt =
        mode === "subscribe" ? leaseExpiry(req.query["hub.lease_seconds"]) : undefined;
      await db
        .update(adminSettings)
        .set({ youtube: { ...youtube, subscriptionExpiresAt }, updatedAt: new Date() })
        .where(eq(adminSettings.id, settings.id));
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return res.status(200).send(challenge);
    }

    return res.status(400).json({ error: "Invalid verification request" });
  }

  // POST request = new video notification
  if (req.method === "POST") {
    try {
      const rawBody = await getRawBody(req);

      // Fail closed: without a secret anyone could POST a fake feed entry and
      // publish a post as the creator. Subscribe with hub.secret set to this.
      const webhookSecret = process.env.YOUTUBE_WEBHOOK_SECRET;
      if (!webhookSecret) {
        console.error("YOUTUBE_WEBHOOK_SECRET is not set; rejecting notification");
        return res.status(503).json({ error: "Webhook not configured" });
      }
      const signature = req.headers["x-hub-signature"] as string | undefined;
      if (!verifySignature(rawBody, signature, webhookSecret)) {
        console.error("YouTube webhook signature verification failed");
        return res.status(403).json({ error: "Invalid signature" });
      }

      const body = rawBody.toString("utf8");
      console.log("Received YouTube notification:", body.slice(0, 500));

      // Parse the Atom feed
      const parsed = parseYouTubeAtom(body);

      if (!parsed) {
        console.log("Could not parse video data from notification");
        return res.status(200).json({ received: true, processed: false });
      }

      console.log(`Parsed video: ${parsed.videoId} - ${parsed.title}`);

      // Check if this is a deletion notification (deleted entries have different format)
      if (body.includes("<at:deleted-entry")) {
        console.log("Ignoring deletion notification");
        return res.status(200).json({ received: true, processed: false, reason: "deletion" });
      }

      const settings = await db.query.adminSettings.findFirst();
      const youtube = (settings?.youtube as YouTubeSettings | null) ?? {};
      if (!youtube.channelId || parsed.channelId !== youtube.channelId) {
        return res.status(200).json({ received: true, processed: false, reason: "other channel" });
      }

      // Check if a blog post with this youtubeId already exists
      const existingPost = await db.query.blogPosts.findFirst({
        where: eq(blogPosts.youtubeId, parsed.videoId),
      });

      if (existingPost) {
        console.log(`Video ${parsed.videoId} already exists as post: ${existingPost.slug}`);
        return res.status(200).json({
          received: true,
          processed: true,
          result: { alreadyExists: true, slug: existingPost.slug },
        });
      }

      // Get the creator user for authoring
      const creator = await db.query.users.findFirst({
        where: eq(users.isCreator, true),
      });

      if (!creator) {
        console.error("No creator user found in database");
        return res.status(200).json({ received: true, processed: false, error: "No creator user" });
      }

      // Create a new video blog post
      const slug = parsed.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 100);

      const [newPost] = await db
        .insert(blogPosts)
        .values({
          slug: `${slug}-${parsed.videoId}`,
          title: parsed.title,
          description: `Watch: ${parsed.title}`,
          contentType: "video",
          youtubeId: parsed.videoId,
          authorId: creator.id,
          status: youtube.autoPublish ? "published" : "draft",
          visibility: youtube.defaultVisibility ?? "public",
          bentoSize: "medium",
          bentoOrder: 0,
          publishedAt: youtube.autoPublish ? new Date() : null,
          labels: youtube.defaultLabels ?? [],
        })
        .returning({ id: blogPosts.id, slug: blogPosts.slug });

      console.log("Created video post:", newPost);
      if (!newPost) throw new Error("Failed to create video post");

      return res.status(200).json({
        received: true,
        processed: true,
        result: { created: true, slug: newPost.slug, id: newPost.id },
      });
    } catch (error) {
      console.error("Error processing YouTube notification:", error);
      // Return 200 to prevent retries for permanent failures
      return res.status(200).json({ received: true, processed: false });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
