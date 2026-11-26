import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { db } from "@/src/db";
import { stripeSubscriptions, users } from "@/src/db/schema";
import {
  type Entitlement,
  higherPlan,
  isSupporterPlan,
  planFromPrice,
  resolveEntitlement,
  type SupporterPlan,
  subscriptionGrantsAccess,
} from "./plans";

/**
 * The one place Stripe state enters the database (after
 * github.com/t3dotgg/stripe-recommendations). Pulls the customer's whole
 * billing state from Stripe, rewrites their stripe_subscriptions row, then
 * recomputes users.clerkPlan / clerkPlanStatus / tier / tierValidUntil.
 *
 * Never trust an event payload: every caller (webhook, post-checkout, manual
 * sync) just passes a customer id. Idempotent and safe to replay.
 */
export async function syncStripeDataToDb(customerId: string): Promise<SyncResult | null> {
  const stripe = getStripe();

  const userId = await resolveUserId(stripe, customerId);
  if (userId === null) {
    console.warn(`[stripe/sync] No user for customer ${customerId}; skipping`);
    return null;
  }

  const [subscriptionState, lifetimePurchase] = await Promise.all([
    fetchSubscriptionState(stripe, customerId),
    fetchLifetimePurchase(stripe, customerId),
  ]);

  const values = {
    stripeCustomerId: customerId,
    ...subscriptionState,
    lifetimePlan: lifetimePurchase?.plan ?? null,
    lifetimePaymentIntentId: lifetimePurchase?.paymentIntentId ?? null,
    updatedAt: new Date(),
  };

  // manualPlan / manualPlanUntil are deliberately left out of the update set
  await db
    .insert(stripeSubscriptions)
    .values({ userId, ...values })
    .onConflictDoUpdate({ target: stripeSubscriptions.userId, set: values });

  const entitlement = await recomputeUserEntitlement(userId);
  return { userId, customerId, status: subscriptionState.status, entitlement };
}

export interface SyncResult {
  userId: number;
  customerId: string;
  status: string;
  entitlement: Entitlement;
}

/**
 * Re-derive the user's plan and tier from their stripe_subscriptions row
 * (Stripe state + manual grant). Writes the legacy users.clerkPlan /
 * clerkPlanStatus columns plus users.tier / tierValidUntil.
 */
export async function recomputeUserEntitlement(userId: number): Promise<Entitlement> {
  const row = await db.query.stripeSubscriptions.findFirst({
    where: eq(stripeSubscriptions.userId, userId),
  });

  const entitlement = resolveEntitlement({
    subscription: row
      ? {
          status: row.status,
          plan: isSupporterPlan(row.plan) ? row.plan : null,
          currentPeriodEnd: row.currentPeriodEnd,
        }
      : null,
    lifetimePlan: isSupporterPlan(row?.lifetimePlan) ? row.lifetimePlan : null,
    manual: row
      ? {
          plan: isSupporterPlan(row.manualPlan) ? row.manualPlan : null,
          until: row.manualPlanUntil,
        }
      : null,
  });

  await db
    .update(users)
    .set({
      clerkPlan: entitlement.plan,
      clerkPlanStatus: entitlement.planStatus,
      tier: entitlement.tier,
      tierValidUntil: entitlement.validUntil,
    })
    .where(eq(users.id, userId));

  return entitlement;
}

/** users.id for a customer: by users.stripeCustomerId, else the customer's metadata */
async function resolveUserId(stripe: Stripe, customerId: string): Promise<number | null> {
  const byColumn = await db.query.users.findFirst({
    where: eq(users.stripeCustomerId, customerId),
    columns: { id: true },
  });
  if (byColumn) return byColumn.id;

  const customer = await stripe.customers.retrieve(customerId);
  if (customer.deleted) return null;
  const id = Number.parseInt(customer.metadata?.userId ?? "", 10);
  if (!Number.isFinite(id)) return null;

  const byMetadata = await db.query.users.findFirst({
    where: eq(users.id, id),
    columns: { id: true, stripeCustomerId: true },
  });
  if (!byMetadata) return null;
  // The user already has a different customer; this one is a stray, ignore it
  if (byMetadata.stripeCustomerId && byMetadata.stripeCustomerId !== customerId) return null;
  if (!byMetadata.stripeCustomerId) {
    await db.update(users).set({ stripeCustomerId: customerId }).where(eq(users.id, id));
  }
  return byMetadata.id;
}

type SubscriptionState = Pick<
  typeof stripeSubscriptions.$inferInsert,
  | "status"
  | "subscriptionId"
  | "priceId"
  | "productId"
  | "plan"
  | "interval"
  | "currentPeriodStart"
  | "currentPeriodEnd"
  | "cancelAtPeriodEnd"
  | "paymentMethodBrand"
  | "paymentMethodLast4"
> & { status: string };

const NO_SUBSCRIPTION: SubscriptionState = {
  status: "none",
  subscriptionId: null,
  priceId: null,
  productId: null,
  plan: null,
  interval: null,
  currentPeriodStart: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  paymentMethodBrand: null,
  paymentMethodLast4: null,
};

async function fetchSubscriptionState(
  stripe: Stripe,
  customerId: string,
): Promise<SubscriptionState> {
  const { data } = await stripe.subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 10,
    expand: ["data.default_payment_method"],
  });
  if (data.length === 0) return NO_SUBSCRIPTION;

  // Newest first. Prefer one that grants access, in case an old canceled one
  // sits beside it (the dashboard's one-subscription limit should prevent two live ones).
  const subscription = data.find((s) => subscriptionGrantsAccess(s.status)) ?? data[0]!;
  const item = subscription.items.data[0];
  const price = item?.price;
  const productId = typeof price?.product === "string" ? price.product : (price?.product?.id ?? null);

  let plan = planFromPrice({
    priceId: price?.id,
    productId,
    priceMetadata: price?.metadata,
  });
  if (!plan && productId) {
    const product = await stripe.products.retrieve(productId);
    plan = planFromPrice({ productMetadata: product.metadata });
  }
  if (!plan) {
    console.warn(
      `[stripe/sync] Subscription ${subscription.id} price ${price?.id} maps to no plan; check the price env vars / STRIPE_PRODUCT_MAPPING`,
    );
  }

  const pm = subscription.default_payment_method;
  const card = pm && typeof pm !== "string" ? pm.card : null;
  const interval = price?.recurring?.interval ?? null;

  return {
    status: subscription.status,
    subscriptionId: subscription.id,
    priceId: price?.id ?? null,
    productId,
    plan,
    interval,
    currentPeriodStart: item ? new Date(item.current_period_start * 1000) : null,
    currentPeriodEnd: item ? new Date(item.current_period_end * 1000) : null,
    cancelAtPeriodEnd: subscription.cancel_at_period_end || subscription.cancel_at !== null,
    paymentMethodBrand: card?.brand ?? null,
    paymentMethodLast4: card?.last4 ?? null,
  };
}

/**
 * The best lifetime (one-time) purchase still standing: a succeeded payment
 * intent carrying our plan metadata whose charge is not fully refunded or
 * disputed. Checkout stamps that metadata on lifetime purchases.
 */
async function fetchLifetimePurchase(
  stripe: Stripe,
  customerId: string,
): Promise<{ plan: SupporterPlan; paymentIntentId: string } | null> {
  const { data } = await stripe.paymentIntents.list({
    customer: customerId,
    limit: 100,
    expand: ["data.latest_charge"],
  });

  let best: { plan: SupporterPlan; paymentIntentId: string } | null = null;
  for (const intent of data) {
    if (intent.status !== "succeeded") continue;
    if (intent.metadata?.kind !== "lifetime") continue;
    const plan = intent.metadata?.plan;
    if (!isSupporterPlan(plan)) continue;

    const charge = intent.latest_charge;
    if (charge && typeof charge !== "string" && (charge.refunded || charge.disputed)) continue;

    if (higherPlan(best?.plan, plan) !== best?.plan) {
      best = { plan, paymentIntentId: intent.id };
    }
  }
  return best;
}
