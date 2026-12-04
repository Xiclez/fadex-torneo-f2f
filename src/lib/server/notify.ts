import { copy } from "@/content/torneo";
import { db } from "@/lib/server/db";
import { getRegistration } from "@/lib/server/registrations";

/**
 * Confirmación por WhatsApp (Evolution API v2, igual que Trascendental):
 * POST {EVOLUTION_API_URL}/message/sendText/{EVOLUTION_INSTANCE} con header `apikey`.
 * Opcional: sin las variables de entorno no se envía nada y el registro queda igual de pagado.
 * Si ORGANIZER_WHATSAPP está definido, el organizador recibe un aviso por cada inscripción.
 */

const waNumber = (tenDigits: string) => `52${tenDigits.replace(/\D/g, "").slice(-10)}`;

const evolutionReady = () => Boolean(process.env.EVOLUTION_API_URL && process.env.EVOLUTION_INSTANCE && process.env.EVOLUTION_API_KEY);

async function sendText(number: string, text: string) {
  const base = process.env.EVOLUTION_API_URL!.replace(/\/$/, "");
  const res = await fetch(`${base}/message/sendText/${encodeURIComponent(process.env.EVOLUTION_INSTANCE!)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.EVOLUTION_API_KEY! },
    body: JSON.stringify({ number, text }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Evolution ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

/** Nunca lanza: el error queda guardado en el registro. */
export async function notifyPaid(id: string) {
  if (!evolutionReady()) return;
  const reg = await getRegistration(id);
  if (!reg || reg.status !== "paid" || reg.whatsapp_sent_at) return;
  try {
    for (const m of reg.members) await sendText(waNumber(m.whatsapp), copy.whatsappConfirm(m.name, reg.team_name));
    const organizer = process.env.ORGANIZER_WHATSAPP;
    if (organizer) {
      const lines = reg.members.map((m) => `• ${m.name} · ${m.whatsapp} · ${m.genres.join(", ")}`).join("\n");
      await sendText(
        waNumber(organizer),
        `✅ Nueva inscripción Torneo F2F (${reg.seats === 2 ? "pareja" : "individual"}) · $${reg.amount_total / 100}` +
          `${reg.team_name ? `\nEquipo: ${reg.team_name}` : ""}\n${lines}`,
      );
    }
    await db()`update registrations set whatsapp_sent_at = now(), whatsapp_error = null where id = ${id}`;
  } catch (err) {
    const msg = (err instanceof Error ? err.message : String(err)).slice(0, 500);
    console.error("[notify]", msg);
    await db()`update registrations set whatsapp_error = ${msg} where id = ${id}`.catch(() => {});
  }
}
