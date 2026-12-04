import type { Metadata } from "next";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { dbConfigured } from "@/lib/server/db";
import { cancelPending, stripe } from "@/lib/server/registrations";

export const metadata: Metadata = { title: "Pago cancelado", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Stripe manda aquí al cancelar. Libera el lugar al instante (en vez de esperar los 35 min)
 * y expira la sesión en Stripe para que ya no se pueda pagar con ese link.
 */
export default async function CanceladoPage({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  if (r && UUID.test(r) && dbConfigured()) {
    try {
      const sessionId = await cancelPending(r);
      if (sessionId) await stripe().checkout.sessions.expire(sessionId).catch(() => {});
    } catch (err) {
      console.error("[cancelado]", err);
    }
  }

  return (
    <main className="mx-auto flex min-h-[100svh] max-w-3xl flex-col justify-center px-4 py-24 sm:px-8">
      <RotateCcw className="size-12 text-lilac" aria-hidden />
      <h1 className="mt-8 font-display text-[clamp(2.25rem,8vw,4rem)] font-black uppercase leading-none">No se hizo el cargo</h1>
      <p className="mt-6 max-w-xl leading-relaxed text-snow/85">
        Cancelaste el pago, así que no se te cobró nada y el lugar volvió a quedar libre. Tus datos siguen en el formulario por si quieres intentarlo de nuevo.
      </p>
      <Link
        href="/#registro"
        className="label mt-12 inline-flex min-h-13 w-fit items-center rounded-2xl bg-purple px-8 text-[11px] text-snow transition-colors hover:bg-[#9b47ff]"
      >
        Volver al registro
      </Link>
    </main>
  );
}
