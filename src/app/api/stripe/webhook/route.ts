import { after } from "next/server";
import { notifyPaid } from "@/lib/server/notify";
import { expireSession, fulfillSession, stripe } from "@/lib/server/registrations";

/**
 * POST /api/stripe/webhook — fuente de verdad del pago.
 * Eventos: checkout.session.completed, checkout.session.expired.
 * Local: `npm run stripe:listen` (Stripe CLI → localhost:3000/api/stripe/webhook).
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Webhook no configurado", { status: 400 });

  const payload = await request.text();
  let evt;
  try {
    evt = stripe().webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    console.error("[webhook] firma inválida", err);
    return new Response("Firma inválida", { status: 400 });
  }

  try {
    switch (evt.type) {
      case "checkout.session.completed": {
        const { paidNowId } = await fulfillSession(evt.data.object.id);
        if (paidNowId) after(() => notifyPaid(paidNowId));
        break;
      }
      case "checkout.session.expired":
        await expireSession(evt.data.object.id);
        break;
    }
  } catch (err) {
    console.error("[webhook]", evt.type, err);
    return new Response("Error procesando evento", { status: 500 }); // Stripe reintenta
  }
  return Response.json({ received: true });
}
