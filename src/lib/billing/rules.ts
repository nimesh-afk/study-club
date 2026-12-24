// Prices and payment rules (roadmap job A). Pure functions, with tests.

// Nimesh, 23 December 2026: Premium is A$20 a month per student, for every subject.
// The price itself lives in Stripe (its id in STRIPE_PRICE_ID); the app checks it matches these.
export const PRICE_CENTS = 2000;
export const CURRENCY = "aud";
export const SELLER = "Geval Pty Ltd, trading as Study Club";
export const ABN = "85 154 155 718";
// Shown to the public on /refunds and the plan page (Nimesh, 24 December 2026).
export const CONTACT_EMAIL = "thestudyclub@geval.com.au";

// The subjects Premium covers, named on the plan page. Study Club is VCE Units 3/4 only
// (Nimesh, 23 December 2026). Add a subject here when it's ready to be sold.
export const COVERED = ["BIOL34", "CHEM34", "GENM34", "METH34", "PSYC34"];

// While this is false, real cards can't be charged, whatever key is set. Turn it on only when
// Nimesh says yes to live payments and every job under "Before anyone pays" is done.
export const REAL_PAYMENTS: boolean = false;

// Geval is registered for GST from this day and takes no payments before it (Nimesh, 24 December
// 2026), so even with REAL_PAYMENTS on, real cards can't be charged earlier. Melbourne time.
export const PAYMENTS_FROM = new Date("2027-01-01T00:00:00+11:00");

// A card that fails keeps Premium this long after the first failed payment, while Stripe tries
// again. After that the account moves to Free until a payment goes through.
export const GRACE_DAYS = 7;

export type BillingMode = "off" | "test" | "real";

export function billingMode(
  secretKey: string | undefined,
  webhookSecret: string | undefined,
  priceId: string | undefined,
  realAllowed = REAL_PAYMENTS,
  now = new Date(),
): BillingMode {
  if (!secretKey || !webhookSecret || !priceId?.startsWith("price_")) return "off";
  if (/^(sk|rk)_test_/.test(secretKey)) return "test";
  return realAllowed && now >= PAYMENTS_FROM && /^(sk|rk)_live_/.test(secretKey) ? "real" : "off";
}

// Does this subscription give Premium right now? A card Stripe is still retrying does, for
// GRACE_DAYS after the first failure: a child shouldn't lose features because a card expired.
export function givesAccess(status: string, paymentFailedAt: string | null = null, now = new Date()): boolean {
  if (status === "active" || status === "trialing") return true;
  if (status !== "past_due") return false;
  if (!paymentFailedAt) return true; // the failure hasn't reached us yet: the grace starts when it does
  return now.getTime() - new Date(paymentFailedAt).getTime() < GRACE_DAYS * 86_400_000;
}

// Is this subscription still running (so it must be cancelled before an account goes)?
// Wider than givesAccess: a card past its grace still gets charged when Stripe tries again.
export function stillBilling(status: string): boolean {
  return status === "active" || status === "trialing" || status === "past_due" || status === "unpaid";
}

export function price(cents = PRICE_CENTS): string {
  return `A$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;
}

// Is the price in Stripe the one this page promises? "inclusive" means GST is inside the A$20,
// not added on top of it.
export function priceMatches(p: {
  currency?: string;
  unit_amount?: number | null;
  recurring?: { interval?: string } | null;
  active?: boolean;
  tax_behavior?: string | null;
}): boolean {
  return p.active === true && p.tax_behavior === "inclusive" && p.currency === CURRENCY && p.unit_amount === PRICE_CENTS && p.recurring?.interval === "month";
}

// Who may pay for a student: a parent linked to them, or the student themself if they're 16 or
// over and agreed for themself. A student under 16 never sees a checkout.
export function mayPay(
  payer: { id: string; role: string },
  student: { id: string; year_level: number | null; agrees_for_self: boolean; self_agreed_at: string | null },
  linkedParentIds: string[],
): boolean {
  if (payer.role === "parent") return linkedParentIds.includes(payer.id);
  if (payer.role === "student") return payer.id === student.id && paysForSelf(student);
  return false;
}

export function paysForSelf(s: { year_level: number | null; agrees_for_self: boolean; self_agreed_at: string | null }): boolean {
  // Years 10 to 12 only, as for agreeing (src/lib/consent.ts).
  return s.agrees_for_self && s.self_agreed_at !== null && s.year_level !== null && s.year_level >= 10;
}

// Which subjects a student keeps when Premium ends: the one they had on Free before paying, if
// they still have it, or otherwise the first of their subjects by name. Progress in the others is kept.
export function subjectOnFree(enrolled: { id: string; name: string }[], freeSubjectId: string | null): string | null {
  if (enrolled.length === 0) return null;
  if (freeSubjectId && enrolled.some((s) => s.id === freeSubjectId)) return freeSubjectId;
  return [...enrolled].sort((a, b) => a.name.localeCompare(b.name))[0].id;
}

// The events we act on, and which Stripe subscription each one is about.
export const HANDLED_EVENTS = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
  "charge.refunded",
  "charge.dispute.created",
  "radar.early_fraud_warning.created",
] as const;

type EventObject = {
  id?: string;
  subscription?: string | { id: string } | null;
  customer?: string | { id: string } | null;
  charge?: string | { id: string } | null;
  parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null;
};

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : (v?.id ?? null));

export function subscriptionIdOf(type: string, object: EventObject): string | null {
  if (type.startsWith("customer.subscription.")) return object.id ?? null;
  if (type === "checkout.session.completed") return idOf(object.subscription);
  // Invoices name their subscription under parent since Stripe's 2025-03-31 API, and directly before.
  if (type.startsWith("invoice.")) return idOf(object.parent?.subscription_details?.subscription) ?? idOf(object.subscription);
  return null;
}

// Stripe's API takes form fields like items[0][quantity]=2.
type Field = string | number | boolean | Field[] | { [key: string]: Field };
export function formFields(value: { [key: string]: Field }): URLSearchParams {
  const out = new URLSearchParams();
  const add = (name: string, v: Field) => {
    if (Array.isArray(v)) v.forEach((item, i) => add(`${name}[${i}]`, item));
    else if (typeof v === "object") for (const [k, item] of Object.entries(v)) add(`${name}[${k}]`, item);
    else out.append(name, String(v));
  };
  for (const [k, v] of Object.entries(value)) add(k, v);
  return out;
}

export function customerIdOf(object: EventObject): string | null {
  return idOf(object.customer);
}

// A dispute or fraud warning names its charge, not its customer.
export function chargeIdOf(object: EventObject): string | null {
  return idOf(object.charge);
}
