import { and, eq, isNull } from "drizzle-orm";
import type { IncomingHttpHeaders } from "node:http";
import { getStripe } from "@/lib/stripe";
import { db } from "@/src/db";
import { users } from "@/src/db/schema";

type BillingUser = Pick<
  typeof users.$inferSelect,
  "id" | "workosId" | "email" | "displayName" | "stripeCustomerId"
>;

/**
 * The user's one Stripe customer, created on first checkout and stored on
 * users.stripeCustomerId. Concurrent first checkouts share one customer: the
 * create call is idempotent per user, and only the first writer sets the column.
 */
export async function getOrCreateStripeCustomer(user: BillingUser): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await getStripe().customers.create(
    {
      email: user.email ?? undefined,
      name: user.displayName || undefined,
      metadata: {
        userId: String(user.id),
        ...(user.workosId ? { workosId: user.workosId } : {}),
      },
    },
    { idempotencyKey: `customer-create:${user.id}:${user.email ?? ""}`.slice(0, 255) },
  );

  const [claimed] = await db
    .update(users)
    .set({ stripeCustomerId: customer.id })
    .where(and(eq(users.id, user.id), isNull(users.stripeCustomerId)))
    .returning({ stripeCustomerId: users.stripeCustomerId });
  if (claimed?.stripeCustomerId) return claimed.stripeCustomerId;

  // Lost a race with another request; use whatever it stored
  const row = await db.query.users.findFirst({
    where: eq(users.id, user.id),
    columns: { stripeCustomerId: true },
  });
  if (!row?.stripeCustomerId) throw new Error("Failed to store Stripe customer");
  return row.stripeCustomerId;
}

/**
 * The site's public origin for Stripe return URLs: NEXT_PUBLIC_URL when set,
 * otherwise the request's own host (dev, previews).
 */
export function getAppOrigin(headers: IncomingHttpHeaders | Headers): string {
  const configured = process.env.NEXT_PUBLIC_URL?.trim().replace(/\/+$/, "");
  if (configured) return configured;

  const get = (name: string): string | undefined => {
    if (headers instanceof Headers) return headers.get(name) ?? undefined;
    const value = headers[name];
    return Array.isArray(value) ? value[0] : value;
  };
  const host = get("x-forwarded-host") ?? get("host") ?? "localhost:3000";
  const proto =
    get("x-forwarded-proto")?.split(",")[0]?.trim() ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`;
}
