import { and, eq } from "drizzle-orm";
import type { NextApiRequest, NextApiResponse } from "next";
import { secretMatches } from "@/lib/secrets";
import { db } from "@/src/db";
import { inventoryItems } from "@/src/db/schema";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Server-to-server auth (Netvulo / internal callers)
  if (!secretMatches(req.headers["x-api-key"], process.env.INVENTORY_API_KEY)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { slug } = req.query;
  if (!slug || typeof slug !== "string") {
    return res.status(400).json({ error: "Missing slug" });
  }

  try {
    const item = await db.query.inventoryItems.findFirst({
      where: and(eq(inventoryItems.slug, slug), eq(inventoryItems.isArchived, false)),
    });

    if (!item) {
      return res.status(404).json({ error: "Item not found" });
    }

    // Cache for 5 minutes
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=60");
    return res.status(200).json(item);
  } catch (error) {
    console.error("[inventory/items/slug] Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
