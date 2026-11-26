import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { syncStripeDataToDb } from "@/src/lib/stripe/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Stripe webhook. Verifies the signature against the raw body, pulls the
 * customer id out of the event and re-syncs that customer from Stripe. The
 * event payload itself is never trusted or stored, so replays and
 * out-of-order delivery are harmless.
 *
 * Must stay public (no auth middleware): POST /api/stripe/webhook
 */
const SYNC_EVENTS = new Set<Stripe.Event.Type>([
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "customer.subscription.pending_update_applied",
  "customer.subscription.pending_update_expired",
  "customer.subscription.trial_will_end",
  "invoice.paid",
  "invoice.payment_failed",
  "invoice.payment_action_required",
  "invoice.upcoming",
  "invoice.marked_uncollectible",
  "invoice.payment_succeeded",
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "payment_intent.canceled",
  // Lifetime purchases are revoked by refunds and disputes
  "charge.refunded",
  "charge.dispute.created",
  "charge.dispute.closed",
]);

export async function POST(req: Request): Promise<Response> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[stripe/webhook] STRIPE_WEBHOOK_SECRET is not set");
    return Response.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const signature = req.headers.get("stripe-signature");
  if (!signature) return Response.json({ error: "Missing signature" }, { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    console.error("[stripe/webhook] Signature verification failed:", error);
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!SYNC_EVENTS.has(event.type)) return Response.json({ received: true });

  const customerId = await extractCustomerId(event);
  if (!customerId) {
    // e.g. a guest payment with no customer; nothing of ours to sync
    console.warn(`[stripe/webhook] ${event.type} ${event.id} has no customer`);
    return Response.json({ received: true });
  }

  try {
    await syncStripeDataToDb(customerId);
  } catch (error) {
    // 500 makes Stripe retry with backoff; the sync is idempotent
    console.error(`[stripe/webhook] Sync failed for ${customerId} (${event.type}):`, error);
    return Response.json({ error: "Sync failed" }, { status: 500 });
  }

  return Response.json({ received: true });
}

async function extractCustomerId(event: Stripe.Event): Promise<string | null> {
  const object = event.data.object as {
    object?: string;
    customer?: string | { id: string } | null;
    charge?: string | { id: string } | null;
  };

  // Disputes carry the charge, not the customer
  if (object.object === "dispute" && object.charge) {
    const chargeId = typeof object.charge === "string" ? object.charge : object.charge.id;
    const charge = await getStripe().charges.retrieve(chargeId);
    return idOf(charge.customer);
  }
  return idOf(object.customer);
}

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}
