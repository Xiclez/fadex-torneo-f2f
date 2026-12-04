import { genres, MAX_GENRES } from "@/content/torneo";

/**
 * Validación compartida: el formulario la usa para mostrar errores en vivo y
 * /api/registro la vuelve a correr en el servidor (nunca confiar en el navegador).
 */

export type Mode = "solo" | "pareja";

/** Lugares: pagados + apartados (checkout en curso) + libres = total. */
export type Cupo = { total: number; paid: number; reserved: number; left: number };

export type MemberInput = { name: string; whatsapp: string; genres: string[] };
export type RegistroInput = { mode: Mode; team: string; members: MemberInput[] };

export type Member = { name: string; whatsapp: string; genres: string[] };
export type Registro = { mode: Mode; team: string | null; members: Member[] };

export type FieldErrors = Partial<Record<string, string>>;

const clean = (s: unknown, max: number) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

/** 10 dígitos MX. Acepta +52, 52 o 521 al inicio y cualquier separador. */
export function normalizeWhatsapp(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.length === 13 && d.startsWith("521")) d = d.slice(3);
  else if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
  return d;
}

/** "6141234567" → "614 123 4567" */
export const formatWhatsapp = (d: string) => [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(" ");

export const seatsFor = (mode: Mode) => (mode === "pareja" ? 2 : 1);

export function validate(input: RegistroInput): { ok: true; value: Registro } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const mode: Mode = input.mode === "pareja" ? "pareja" : "solo";
  const count = seatsFor(mode);
  const team = clean(input.team, 40) || null;

  const members: Member[] = [];
  for (let i = 0; i < count; i++) {
    const m = input.members?.[i] ?? { name: "", whatsapp: "", genres: [] };
    const name = clean(m.name, 50);
    const whatsapp = normalizeWhatsapp(String(m.whatsapp ?? ""));
    const picked = Array.from(new Set((Array.isArray(m.genres) ? m.genres : []).map((g) => clean(g, 30)).filter(Boolean)));

    if (name.length < 2) errors[`m${i}.name`] = "Escribe tu nombre o nombre de DJ.";
    if (whatsapp.length !== 10) errors[`m${i}.whatsapp`] = "WhatsApp de 10 dígitos.";
    if (!picked.length) errors[`m${i}.genres`] = "Elige al menos un género.";
    else if (picked.length > MAX_GENRES) errors[`m${i}.genres`] = `Máximo ${MAX_GENRES} géneros.`;
    else if (picked.some((g) => !(genres as readonly string[]).includes(g) && g.length < 2)) errors[`m${i}.genres`] = "Género inválido.";

    members.push({ name, whatsapp, genres: picked.slice(0, MAX_GENRES) });
  }
  if (count === 2 && members[0].whatsapp && members[0].whatsapp === members[1].whatsapp && !errors["m1.whatsapp"]) {
    errors["m1.whatsapp"] = "Cada integrante necesita su propio WhatsApp.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { mode, team, members } };
}
