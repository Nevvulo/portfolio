import type { NextApiRequest, NextApiResponse } from "next";
import { getStripe } from "@/lib/stripe";
import { getCurrentUserApi } from "@/src/db/api-auth";

export interface BillingDocument {
  id: string;
  number: string | null;
  createdAt: string;
  amount: number; // minor units
  currency: string;
  status: string | null;
  /** Stripe-hosted invoice page (with receipt download once paid) */
  hostedUrl: string | null;
  pdfUrl: string | null;
}

/**
 * GET → { invoices } for the signed-in user's own customer, newest first.
 * Links point at Stripe-hosted pages; nothing is generated here.
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ invoices: BillingDocument[] } | { error: string }>,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const user = await getCurrentUserApi(req);
  if (!user) {
    return res.status(401).json({ error: "Not authenticated" });
  }
  if (!user.stripeCustomerId) {
    return res.status(200).json({ invoices: [] });
  }

  try {
    const { data } = await getStripe().invoices.list({
      customer: user.stripeCustomerId,
      limit: 24,
    });
    const invoices = data
      .filter((invoice) => invoice.status !== "draft")
      .map((invoice) => ({
        id: invoice.id ?? "",
        number: invoice.number ?? null,
        createdAt: new Date(invoice.created * 1000).toISOString(),
        amount: invoice.status === "paid" ? invoice.amount_paid : invoice.amount_due,
        currency: invoice.currency,
        status: invoice.status ?? null,
        hostedUrl: invoice.hosted_invoice_url ?? null,
        pdfUrl: invoice.invoice_pdf ?? null,
      }));
    return res.status(200).json({ invoices });
  } catch (error) {
    console.error("[stripe/invoices] Failed to list invoices:", error);
    return res.status(500).json({ error: "Could not load invoices" });
  }
}
