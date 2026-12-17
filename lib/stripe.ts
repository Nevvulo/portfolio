import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Server-side Stripe client, created on first use so a missing key fails the
 * request that needs it rather than every module that imports this file.
 */
export function getStripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client = new Stripe(key, { typescript: true });
  return client;
}

export { findAllowedPrice, getConfiguredPrices } from "@/src/lib/stripe/plans";
