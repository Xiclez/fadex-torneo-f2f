import { currency, inscripcion, site, torneo } from "@/content/torneo";
import { validate, type RegistroInput } from "@/lib/registro";
import { dbConfigured } from "@/lib/server/db";
import { attachSession, cancelPending, createPending, RegistroError, stripe } from "@/lib/server/registrations";

/**
 * POST /api/registro — valida, aparta lugar(es) en Postgres y crea la sesión de Stripe Checkout.
 * El navegador solo manda datos de los integrantes; el precio sale de src/content/torneo.ts.
 */
export async function POST(request: Request) {
  if (!process.env.STRIPE_SECRET_KEY || !dbConfigured()) {
    return Response.json({ error: "Pagos no configurados todavía. Intenta en unos minutos." }, { status: 503 });
  }

  let input: RegistroInput;
  try {
    input = (await request.json()) as RegistroInput;
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const checked = validate(input);
  if (!checked.ok) return Response.json({ error: "Revisa los campos marcados.", errors: checked.errors }, { status: 400 });
  const reg = checked.value;

  let id: string;
  try {
    id = await createPending(reg);
  } catch (err) {
    if (err instanceof RegistroError) {
      return Response.json({ error: err.message, ...(err.field ? { errors: { [err.field]: err.message } } : {}) }, { status: err.status });
    }
    console.error("[registro:db]", err);
    return Response.json({ error: "No pudimos apartar tu lugar. Intenta de nuevo." }, { status: 500 });
  }

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      // Solo tarjeta (incluye Apple Pay / Google Pay): con 8 lugares no se puede apartar uno
      // días esperando un pago en OXXO.
      allowed_payment_method_types: ["card"],
      line_items: reg.members.map((m) => ({
        quantity: 1,
        price_data: {
          currency,
          unit_amount: inscripcion.price * 100,
          product_data: {
            name: `Inscripción ${torneo.title} — ${m.name}`,
            description: `${torneo.city} · Premio $5,000 MXN${reg.team ? ` · Equipo ${reg.team}` : ""}`,
          },
        },
      })),
      locale: "es",
      client_reference_id: id,
      expires_at: Math.floor(Date.now() / 1000) + inscripcion.checkoutMinutes * 60,
      success_url: `${site.url}/gracias?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site.url}/cancelado?r=${id}`,
      payment_intent_data: {
        description: `${torneo.title} · ${reg.members.map((m) => m.name).join(" + ")}`,
        metadata: { registration_id: id },
      },
      metadata: {
        registration_id: id,
        modo: reg.mode,
        equipo: reg.team ?? "",
        ...Object.fromEntries(reg.members.flatMap((m, i) => [[`dj${i + 1}`, m.name], [`dj${i + 1}_whatsapp`, m.whatsapp], [`dj${i + 1}_generos`, m.genres.join(", ").slice(0, 450)]])),
      },
    });
    if (!session.url) throw new Error("Stripe no devolvió URL de checkout");
    await attachSession(id, session.id);
    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[registro:stripe]", err);
    await cancelPending(id).catch(() => {});
    return Response.json({ error: "No se pudo abrir el pago. Intenta de nuevo." }, { status: 502 });
  }
}
