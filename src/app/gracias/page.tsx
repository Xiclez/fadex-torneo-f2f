import type { Metadata } from "next";
import Link from "next/link";
import { after } from "next/server";
import { CheckCircle2, Clock } from "lucide-react";
import { formatPrice, torneo } from "@/content/torneo";
import { ClearDraft } from "@/components/clear-draft";
import { dbConfigured } from "@/lib/server/db";
import { notifyPaid } from "@/lib/server/notify";
import { fulfillSession, getRegistration, stripe } from "@/lib/server/registrations";

export const metadata: Metadata = { title: "Inscripción confirmada", robots: { index: false } };

async function getSession(id: string | undefined) {
  if (!id || !process.env.STRIPE_SECRET_KEY) return null;
  try {
    return await stripe().checkout.sessions.retrieve(id);
  } catch {
    return null;
  }
}

export default async function GraciasPage({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const session = await getSession(session_id);
  const paid = session?.payment_status === "paid";

  // También se confirma aquí (idempotente con el webhook) para no depender de su latencia.
  if (session && paid && dbConfigured()) {
    try {
      const { paidNowId } = await fulfillSession(session.id);
      if (paidNowId) after(() => notifyPaid(paidNowId));
    } catch (err) {
      console.error("[gracias:fulfill]", err);
    }
  }
  const regId = session?.client_reference_id;
  const reg = regId && dbConfigured() ? await getRegistration(regId).catch(() => null) : null;
  const names = reg?.members.map((m) => m.name) ?? [];

  return (
    <main className="relative isolate mx-auto flex min-h-[100svh] max-w-3xl flex-col justify-center px-4 py-24 sm:px-8">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(50%_40%_at_50%_40%,rgb(138_43_255/0.22),transparent_70%)]" aria-hidden />
      {paid ? <ClearDraft /> : null}
      {paid ? <CheckCircle2 className="size-14 text-purple" aria-hidden /> : <Clock className="size-14 text-cyan" aria-hidden />}
      <p className="label mt-8 text-[11px] text-lilac">
        {torneo.title} · {torneo.city}
      </p>
      <h1 className="mt-4 font-display text-[clamp(2.5rem,9vw,5rem)] font-black uppercase leading-[0.95]">
        {paid ? (
          <>
            Estás <span className="text-gradient">dentro</span>
          </>
        ) : (
          "Pago en proceso"
        )}
      </h1>
      {names.length ? <p className="mt-6 font-display text-xl font-bold uppercase tracking-wide text-snow">{names.join(" + ")}</p> : null}
      {reg?.team_name ? <p className="mt-1 text-mute">Equipo {reg.team_name}</p> : null}
      <p className="mt-6 max-w-xl leading-relaxed text-snow/85">
        {paid
          ? "Tu lugar quedó confirmado. Te escribimos por WhatsApp con las reglas, horarios y la sede de la Fase 1. Ve calentando los decks."
          : "En cuanto Stripe confirme tu pago, tu lugar queda apartado y te escribimos por WhatsApp."}
      </p>
      {session?.amount_total != null ? <p className="mt-8 font-display text-4xl font-black tabular-nums">{formatPrice(session.amount_total / 100)}</p> : null}
      <Link
        href="/#cupo"
        className="label mt-12 inline-flex min-h-13 w-fit items-center rounded-2xl bg-purple px-8 text-[11px] text-snow transition-colors hover:bg-[#9b47ff]"
      >
        Ver el cupo
      </Link>
    </main>
  );
}
