import type { NextApiRequest, NextApiResponse } from "next";
import { FEATURES } from "@/constants/features";
import { db } from "@/src/db";
import { consultancyInquiries } from "@/src/db/schema";

export const PROJECT_TYPES = [
  "ai-finish",
  "website",
  "web-app",
  "mobile-app",
  "audit",
  "discord-bot",
  "game",
  "other",
] as const;

export const BUDGETS = ["under-5k", "5k-15k", "15k-50k", "50k-plus", "unsure"] as const;

const PROJECT_LABELS: Record<(typeof PROJECT_TYPES)[number], string> = {
  "ai-finish": "Finish an AI-built project",
  website: "Website",
  "web-app": "Web app",
  "mobile-app": "Mobile app",
  audit: "Code / security review",
  "discord-bot": "Discord bot",
  game: "Game",
  other: "Something else",
};

const BUDGET_LABELS: Record<(typeof BUDGETS)[number], string> = {
  "under-5k": "Under $5k",
  "5k-15k": "$5k–15k",
  "15k-50k": "$15k–50k",
  "50k-plus": "$50k+",
  unsure: "Not sure yet",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Best-effort per-instance throttle: 5 submissions per IP per 10 minutes */
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const recentByIp = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (recentByIp.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  hits.push(now);
  recentByIp.set(ip, hits);
  if (recentByIp.size > 5000) recentByIp.clear();
  return hits.length > RATE_MAX;
}

interface InquiryBody {
  name?: string;
  email?: string;
  company?: string;
  projectType?: string;
  budget?: string;
  description?: string;
  bookedCall?: boolean;
  /** Honeypot — real users never fill this in */
  website?: string;
}

type Inquiry = {
  name: string;
  email: string;
  company: string | null;
  projectType: (typeof PROJECT_TYPES)[number];
  budget: (typeof BUDGETS)[number] | null;
  description: string;
  bookedCall: boolean;
};

/** Discord limits embed field values to 1024 chars and descriptions to 4096 */
const clip = (value: string, max: number) =>
  value.length > max ? `${value.slice(0, max - 1)}…` : value;

/**
 * Pings the consultancy Discord webhook (CONSULTANCY_WEBHOOK_URL, falling back
 * to DISCORD_SUPPORT_WEBHOOK_URL). Retries once on a 429/5xx or network error.
 * Returns whether the ping was delivered.
 */
async function notifyDiscord(inquiry: Inquiry): Promise<boolean> {
  const url = (
    process.env.CONSULTANCY_WEBHOOK_URL ||
    process.env.DISCORD_SUPPORT_WEBHOOK_URL ||
    ""
  ).trim();
  if (!url) {
    console.error(
      "[consultancy/inquiry] CONSULTANCY_WEBHOOK_URL is not set: enquiry saved but Discord was NOT pinged",
    );
    return false;
  }

  const replyLink = `mailto:${inquiry.email}?subject=${encodeURIComponent("Re: your enquiry on nev.so")}`;
  const fields = [
    { name: "Name", value: inquiry.name, inline: true },
    { name: "Email", value: `[${inquiry.email}](${replyLink})`, inline: true },
    ...(inquiry.company ? [{ name: "Company", value: inquiry.company, inline: true }] : []),
    { name: "Project", value: PROJECT_LABELS[inquiry.projectType], inline: true },
    {
      name: "Budget",
      value: inquiry.budget ? BUDGET_LABELS[inquiry.budget] : "Not given",
      inline: true,
    },
    { name: "Booked a call", value: inquiry.bookedCall ? "Yes ✅" : "No", inline: true },
  ];

  const payload = JSON.stringify({
    username: "nev.so leads",
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: clip(`New enquiry from ${inquiry.name}`, 250),
        url: "https://nev.so/#consultancy",
        description: clip(inquiry.description, 4000),
        color: 0xf5a3c7,
        fields: fields.map((f) => ({ ...f, value: clip(f.value, 1000) })),
        footer: { text: "nev.so consultancy" },
        timestamp: new Date().toISOString(),
      },
    ],
  });

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}wait=true`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) return true;
      const detail = await res.text().catch(() => "");
      console.error(
        `[consultancy/inquiry] Webhook responded ${res.status} (attempt ${attempt}):`,
        detail.slice(0, 300),
      );
      if (res.status !== 429 && res.status < 500) return false;
    } catch (error) {
      console.error(`[consultancy/inquiry] Webhook failed (attempt ${attempt}):`, error);
    }
    if (attempt === 1) await new Promise((r) => setTimeout(r, 1200));
  }
  return false;
}

async function saveToDatabase(inquiry: Inquiry): Promise<boolean> {
  try {
    await db.insert(consultancyInquiries).values(inquiry);
    return true;
  } catch (error) {
    console.error("[consultancy/inquiry] Failed to record inquiry:", error);
    return false;
  }
}

/**
 * POST /api/consultancy/inquiry
 *
 * Records a consultancy enquiry from the homepage. Each submission is written
 * to `consultancy_inquiries` (status "new") AND pinged to the consultancy
 * Discord webhook. The lead counts as received if either lands, so one outage
 * never drops an enquiry.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ ok: true } | { error: string }>,
) {
  if (!FEATURES.consultancy) {
    return res.status(404).json({ error: "Not found" });
  }
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body: InquiryBody = req.body ?? {};

  // Honeypot tripped — pretend success so bots don't adapt
  if (body.website) {
    return res.status(200).json({ ok: true });
  }

  const forwarded = req.headers["x-forwarded-for"];
  const ip =
    (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim() ||
    req.socket.remoteAddress ||
    "unknown";
  if (isRateLimited(ip)) {
    return res.status(429).json({ error: "Too many submissions — please try again shortly." });
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const company = body.company?.trim() ?? "";
  const description = body.description?.trim() ?? "";
  const projectType = body.projectType as Inquiry["projectType"];
  const budget = (body.budget || null) as Inquiry["budget"];

  if (name.length < 2 || name.length > 120) {
    return res.status(400).json({ error: "Please provide your name." });
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }
  if (company.length > 120) {
    return res.status(400).json({ error: "Company name is too long." });
  }
  if (!PROJECT_TYPES.includes(projectType)) {
    return res.status(400).json({ error: "Please pick what you'd like to build." });
  }
  if (budget !== null && !BUDGETS.includes(budget)) {
    return res.status(400).json({ error: "Please pick a budget range." });
  }
  if (description.length < 10) {
    return res.status(400).json({ error: "Tell me a little more about your idea." });
  }
  if (description.length > 5000) {
    return res.status(400).json({ error: "Description is too long (5000 characters max)." });
  }

  const inquiry: Inquiry = {
    name,
    email,
    company: company || null,
    projectType,
    budget,
    description,
    bookedCall: body.bookedCall === true,
  };

  const [saved, notified] = await Promise.all([saveToDatabase(inquiry), notifyDiscord(inquiry)]);

  if (!saved && !notified) {
    return res.status(500).json({
      error: "Something went wrong — please try again, or email me directly.",
    });
  }
  return res.status(200).json({ ok: true });
}
