import { currentBillingMode } from "@/lib/billing/stripe";
import { syncSubscription } from "@/lib/billing/service";
import { fromStripe } from "@/lib/billing/signature";

// Stripe tells us here when a subscription starts, changes or ends. Public address, so
// nothing is believed until the signature is checked, and even then we ask Stripe again.
export async function POST(request: Request) {
  const mode = currentBillingMode();
  if (mode === "off") return new Response("Payments are off", { status: 404 });
  const body = await request.text();
  if (!fromStripe(body, request.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET!))
    return new Response("Bad signature", { status: 400 });

  const event = JSON.parse(body) as { type: string; livemode: boolean; data: { object: { id?: string; subscription?: string | null } } };
  if (event.livemode !== (mode === "real")) return new Response("Wrong mode", { status: 400 });
  const object = event.data.object;
  const id = event.type === "checkout.session.completed" ? object.subscription : event.type.startsWith("customer.subscription.") ? object.id : null;
  if (id) {
    try {
      await syncSubscription(id);
    } catch {
      // Stripe tries again later. Nothing about the parent or student is logged.
      console.error("subscription sync failed");
      return new Response("Try again", { status: 500 });
    }
  }
  return new Response("ok");
}
