import type { NextApiRequest, NextApiResponse } from "next";
import { getStripe } from "@/lib/stripe";
import { getCurrentUserApi } from "@/src/db/api-auth";
import { getAppOrigin } from "@/src/lib/stripe/customer";

/**
 * POST (no body) → { url } for the Stripe customer portal of the signed-in
 * user's own customer. Any body is ignored: the customer is never taken from
 * the request.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const user = await getCurrentUserApi(req);
  if (!user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!user.stripeCustomerId) {
    return res.status(404).json({ error: "No billing account yet" });
  }

  const returnTo = req.query.returnTo === "/account" ? "/account" : "/support";

  try {
    const session = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getAppOrigin(req.headers)}${returnTo}`,
    });
    return res.status(200).json({ url: session.url });
  } catch (error) {
    console.error("[stripe/portal] Failed to create session:", error);
    return res.status(500).json({ error: "Could not open billing portal" });
  }
}
