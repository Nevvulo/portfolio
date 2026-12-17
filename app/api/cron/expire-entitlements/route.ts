import { and, isNotNull, lt, ne } from "drizzle-orm";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";
import { recomputeUserEntitlement } from "@/src/lib/stripe/sync";
import { hasBearerKey } from "@/src/lib/auth/shared-key";

/**
 * Cron: re-derive tiers whose stored expiry has passed (hourly, from the gg
 * crontab installed by scripts/deploy-gg.sh).
 *
 * users.tier is what the site checks, and it is only recomputed on a Stripe
 * event or a supporter sync. A manual override (stripe_subscriptions.manual_plan,
 * granted from nevadmin) has no Stripe event when it runs out, so without this
 * an expired override would keep its perks. Active subscriptions are unaffected:
 * resolveEntitlement keeps them on while Stripe says active/past_due.
 */
export async function GET(req: Request) {
  if (
    !hasBearerKey({ authorization: req.headers.get("authorization") ?? undefined }, "CRON_SECRET")
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  const due = await db
    .select({ id: users.id })
    .from(users)
    .where(
      and(
        ne(users.tier, "free"),
        isNotNull(users.tierValidUntil),
        lt(users.tierValidUntil, new Date()),
      ),
    );

  const changed: Array<{ userId: number; tier: string }> = [];
  for (const { id } of due) {
    const e = await recomputeUserEntitlement(id);
    changed.push({ userId: id, tier: e.tier });
  }
  if (changed.length) console.log("[cron/expire-entitlements]", JSON.stringify(changed));
  return Response.json({ ok: true, checked: due.length, changed });
}
