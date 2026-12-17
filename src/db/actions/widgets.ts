"use server";

import { sql } from "drizzle-orm";
import { requireUser } from "../auth";
import { db } from "../index";
import { widgetInteractions } from "../schema";

/** Track a widget interaction (increment count). */
export async function trackWidgetInteraction(widgetId: string) {
  const user = await requireUser();

  await db
    .insert(widgetInteractions)
    .values({
      userId: user.id,
      widgetId,
      interactionCount: 1,
    })
    .onConflictDoUpdate({
      target: [widgetInteractions.userId, widgetInteractions.widgetId],
      set: {
        interactionCount: sql`${widgetInteractions.interactionCount} + 1`,
        lastInteractedAt: new Date(),
      },
    });
}
