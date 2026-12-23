import { HANDLED_EVENTS } from "@/lib/billing/rules";
import { currentBillingMode } from "@/lib/billing/stripe";
import { handleEvent, type StripeEvent } from "@/lib/billing/service";
import { fromStripe } from "@/lib/billing/signature";

// Stripe tells us here when a subscription starts, changes, is paid, fails, ends or is refunded.
// Public address, so nothing is believed until the signature is checked, and even then the
// subscription is read again from Stripe. Each event is handled once (stripe_events).
export async function POST(request: Request) {
  const mode = currentBillingMode();
  if (mode === "off") return new Response("Payments are off", { status: 404 });
  const body = await request.text();
  if (!fromStripe(body, request.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET!))
    return new Response("Bad signature", { status: 400 });

  let event: StripeEvent;
  try {
    event = JSON.parse(body) as StripeEvent;
  } catch {
    return new Response("Bad body", { status: 400 });
  }
  if (event.livemode !== (mode === "real")) return new Response("Wrong mode", { status: 400 });
  if (!(HANDLED_EVENTS as readonly string[]).includes(event.type) || typeof event.id !== "string") return new Response("ok");
  try {
    await handleEvent(event);
  } catch {
    // Stripe tries again later. Nothing about the payer or student is logged.
    console.error("stripe event failed");
    return new Response("Try again", { status: 500 });
  }
  return new Response("ok");
}
