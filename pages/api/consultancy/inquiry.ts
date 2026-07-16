import type { NextApiRequest, NextApiResponse } from "next";
import { db } from "@/src/db";
import { consultancyInquiries } from "@/src/db/schema";

export const PROJECT_TYPES = [
  "website",
  "web-app",
  "mobile-app",
  "discord-bot",
  "game",
  "other",
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface InquiryBody {
  name?: string;
  email?: string;
  projectType?: string;
  description?: string;
  /** Honeypot — real users never fill this in */
  website?: string;
}

/**
 * POST /api/consultancy/inquiry
 *
 * Records a consultancy interest-form submission. Public endpoint used by the
 * homepage consultancy section. Submissions land in `consultancy_inquiries`
 * with status "new" for later follow-up (email notifications etc.).
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ ok: true } | { error: string }>,
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name, email, projectType, description, website }: InquiryBody = req.body ?? {};

  // Honeypot tripped — pretend success so bots don't adapt
  if (website) {
    return res.status(200).json({ ok: true });
  }

  const trimmedName = name?.trim() ?? "";
  const trimmedEmail = email?.trim() ?? "";
  const trimmedDescription = description?.trim() ?? "";

  if (trimmedName.length < 2 || trimmedName.length > 120) {
    return res.status(400).json({ error: "Please provide your name." });
  }
  if (!EMAIL_RE.test(trimmedEmail) || trimmedEmail.length > 254) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }
  if (!PROJECT_TYPES.includes(projectType as (typeof PROJECT_TYPES)[number])) {
    return res.status(400).json({ error: "Please pick what you'd like to build." });
  }
  if (trimmedDescription.length < 10) {
    return res.status(400).json({ error: "Tell me a little more about your idea." });
  }
  if (trimmedDescription.length > 5000) {
    return res.status(400).json({ error: "Description is too long (5000 characters max)." });
  }

  try {
    await db.insert(consultancyInquiries).values({
      name: trimmedName,
      email: trimmedEmail,
      projectType: projectType as string,
      description: trimmedDescription,
    });

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("[consultancy/inquiry] Failed to record inquiry:", error);
    return res.status(500).json({ error: "Something went wrong — please try again." });
  }
}
