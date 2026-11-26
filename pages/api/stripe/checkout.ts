import type { NextApiRequest, NextApiResponse } from "next";
import { eq } from "drizzle-orm";
import { getStripe } from "@/lib/stripe";
import { db } from "@/src/db";
import { getCurrentUserApi } from "@/src/db/api-auth";
import { stripeSubscriptions } from "@/src/db/schema";
import { getAppOrigin, getOrCreateStripeCustomer } from "@/src/lib/stripe/customer";
import { findAllowedPrice, subscriptionGrantsAccess } from "@/src/lib/stripe/plans";

/**
 * POST { priceId } → { clientSecret } for embedded Checkout.
 * Only prices configured in NEXT_PUBLIC_STRIPE_PRICE_* are sold, and every
 * session is tied to the signed-in user's own Stripe customer.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const user = await getCurrentUserApi(req);
  if (!user) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  const configured = findAllowedPrice(req.body?.priceId);
  if (!configured) {
    return res.status(400).json({ error: "Invalid price ID" });
  }

  try {
    const stripe = getStripe();
    const price = await stripe.prices.retrieve(configured.priceId);
    if (!price.active) {
      return res.status(400).json({ error: "This plan is not available" });
    }
    const isRecurring = price.type === "recurring";

    // Plan or period changes on a live subscription go through the portal,
    // not a second subscription (pair with the dashboard's one-subscription limit)
    if (isRecurring) {
      const existing = await db.query.stripeSubscriptions.findFirst({
        where: eq(stripeSubscriptions.userId, user.id),
        columns: { status: true },
      });
      if (subscriptionGrantsAccess(existing?.status)) {
        return res
          .status(409)
          .json({ error: "You already have a subscription", usePortal: true });
      }
    }

    const customerId = await getOrCreateStripeCustomer(user);
    const metadata = {
      userId: String(user.id),
      plan: configured.plan,
      kind: isRecurring ? "subscription" : "lifetime",
    };

    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded",
      customer: customerId,
      mode: isRecurring ? "subscription" : "payment",
      line_items: [{ price: price.id, quantity: 1 }],
      return_url: `${getAppOrigin(req.headers)}/support/thanks?session_id={CHECKOUT_SESSION_ID}`,
      metadata,
      ...(isRecurring
        ? { subscription_data: { metadata } }
        : {
            // syncStripeDataToDb finds lifetime purchases by this metadata
            payment_intent_data: { metadata },
            // A Stripe-hosted invoice + receipt for one-time payments too
            invoice_creation: { enabled: true },
          }),
    });

    return res.status(200).json({ clientSecret: session.client_secret });
  } catch (error) {
    console.error("[stripe/checkout] Failed to create session:", error);
    return res.status(500).json({ error: "Could not start checkout" });
  }
}
