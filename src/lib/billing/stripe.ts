// The only place that talks to Stripe. Server code only. Plain requests, so no extra package.
// Never log what Stripe sends back: it can hold a parent's details.
import { billingMode, formFields } from "./rules";

const API = "https://api.stripe.com/v1";
const API_VERSION = "2025-03-31.basil";

export function currentBillingMode() {
  return billingMode(process.env.STRIPE_SECRET_KEY, process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_PRICE_ID);
}

export async function stripe<T>(method: "GET" | "POST" | "DELETE", path: string, fields?: Parameters<typeof formFields>[0]): Promise<T> {
  if (typeof window !== "undefined" || currentBillingMode() === "off") throw new Error("Payments are off.");
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Stripe-Version": API_VERSION },
    body: fields ? formFields(fields) : undefined,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Stripe answered ${response.status}`);
  return (await response.json()) as T;
}

export type StripeSubscription = {
  id: string;
  status: string;
  customer: string;
  cancel_at_period_end: boolean;
  cancel_at: number | null; // set when it was cancelled on Stripe's own page
  metadata: Record<string, string>;
  items: { data: { id: string; quantity?: number; current_period_end?: number; price?: { id: string } }[] };
};

export type StripePrice = { id: string; active: boolean; currency: string; unit_amount: number | null; recurring: { interval: string } | null };
