// Prices and payment rules (roadmap job 19). Pure functions, with tests.

// Nimesh, 19 December 2026: Premium is A$20 a month for each subject.
export const PRICE_CENTS = 2000;
export const SELLER = "Geval Pty Ltd, trading as Study Club";

// Subjects a parent can pay for. A subject goes here only when every topic has enough
// questions that need nobody else's permission (roadmap jobs 13 and 14). On 19 December 2026
// that's General Maths: its questions come from neither VCAA nor the Edrolo book.
export const ON_SALE = ["GENM34"];

// While this is false, real cards can't be charged, whatever key is set. Turn it on only when
// every job under "Before anyone pays" in docs/ROADMAP.md is done.
export const REAL_PAYMENTS: boolean = false;

export type BillingMode = "off" | "test" | "real";

export function billingMode(secretKey: string | undefined, webhookSecret: string | undefined, realAllowed = REAL_PAYMENTS): BillingMode {
  if (!secretKey || !webhookSecret) return "off";
  if (/^(sk|rk)_test_/.test(secretKey)) return "test";
  return realAllowed && /^(sk|rk)_live_/.test(secretKey) ? "real" : "off";
}

// Does this subscription give access? "past_due" does: Stripe is still retrying the card, and
// a child shouldn't lose their work because a card expired.
export function givesAccess(status: string): boolean {
  return status === "active" || status === "trialing" || status === "past_due";
}

export function monthlyPrice(subjects: number): string {
  const cents = subjects * PRICE_CENTS;
  return `A$${cents % 100 === 0 ? cents / 100 : (cents / 100).toFixed(2)}`;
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
