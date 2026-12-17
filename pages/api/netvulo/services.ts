import type { NextApiRequest, NextApiResponse } from "next";
import { netvuloApiUrl } from "@/lib/netvulo";

export interface SuperLegendService {
  name: string;
  slug: string;
  description: string | null;
  iconUrl: string | null;
}

interface CachedResponse {
  services: SuperLegendService[];
  fetchedAt: number;
}

/** Netvulo speaks snake_case (`icon_url`); accept either spelling and drop junk. */
function normaliseServices(raw: unknown): SuperLegendService[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const s = entry as Record<string, unknown>;
    if (typeof s.slug !== "string" || typeof s.name !== "string") return [];
    const str = (v: unknown) => (typeof v === "string" ? v : null);
    return [
      {
        name: s.name,
        slug: s.slug,
        description: str(s.description),
        iconUrl: str(s.iconUrl) ?? str(s.icon_url),
      },
    ];
  });
}

// Simple in-memory cache (5 minute TTL)
let cachedServices: CachedResponse | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Check cache
  const now = Date.now();
  if (cachedServices && now - cachedServices.fetchedAt < CACHE_TTL_MS) {
    return res.status(200).json({ services: cachedServices.services });
  }

  const url = netvuloApiUrl("services", "super-legend");
  if (!url) {
    return res.status(200).json({ services: [] });
  }

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(`Netvulo API returned ${response.status}`);
      return res.status(200).json({ services: cachedServices?.services ?? [] });
    }

    const services = normaliseServices(await response.json());

    // Update cache
    cachedServices = {
      services,
      fetchedAt: now,
    };

    return res.status(200).json({ services });
  } catch (error) {
    console.error("Failed to fetch Super Legend services:", error);
    // Return cached data if available, otherwise empty
    return res.status(200).json({ services: cachedServices?.services ?? [] });
  }
}
