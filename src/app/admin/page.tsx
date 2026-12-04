import type { Metadata } from "next";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { formatPrice } from "@/content/torneo";
import { formatWhatsapp } from "@/lib/registro";
import { dbConfigured } from "@/lib/server/db";
import { cupo, listRegistrations } from "@/lib/server/registrations";

export const metadata: Metadata = { title: "Inscritos", robots: { index: false } };

/** Panel mínimo para el organizador: lista de inscritos. Acceso con ADMIN_PASSWORD (cookie firmada, 7 días). */

const COOKIE = "f2f_admin";
const token = () => createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update("f2f-admin-v1").digest("hex");

async function isAuthed() {
  if (!process.env.ADMIN_PASSWORD) return false;
  const v = (await cookies()).get(COOKIE)?.value ?? "";
  const t = token();
  return v.length === t.length && timingSafeEqual(Buffer.from(v), Buffer.from(t));
}

async function login(form: FormData) {
  "use server";
  const pass = String(form.get("password") ?? "");
  const real = process.env.ADMIN_PASSWORD ?? "";
  const ok = real.length >= 8 && pass.length === real.length && timingSafeEqual(Buffer.from(pass), Buffer.from(real));
  if (ok) {
    (await cookies()).set(COOKIE, token(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 7, path: "/admin" });
  }
  redirect(ok ? "/admin" : "/admin?e=1");
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  if (!(await isAuthed())) {
    const { e } = await searchParams;
    return (
      <main className="mx-auto flex min-h-[100svh] max-w-sm flex-col justify-center px-4">
        <h1 className="font-display text-2xl font-black uppercase">Inscritos</h1>
        <form action={login} className="mt-6 grid gap-3">
          <input
            type="password"
            name="password"
            autoFocus
            placeholder="Contraseña"
            aria-label="Contraseña"
            className="h-12 rounded-xl border border-line bg-surface px-4 outline-none focus:border-purple"
          />
          <button className="h-12 rounded-xl bg-purple font-display text-sm font-bold uppercase">Entrar</button>
          {e ? <p className="text-sm text-danger">Contraseña incorrecta.</p> : null}
          {!process.env.ADMIN_PASSWORD ? <p className="text-sm text-mute">Define ADMIN_PASSWORD en el servidor.</p> : null}
        </form>
      </main>
    );
  }

  if (!dbConfigured()) return <main className="p-8">Falta DATABASE_URL.</main>;
  const [rows, c] = await Promise.all([listRegistrations(), cupo()]);
  const paidTotal = rows.filter((r) => r.status === "paid").reduce((n, r) => n + r.amount_total, 0) / 100;

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-8">
      <h1 className="font-display text-3xl font-black uppercase">Inscritos</h1>
      <p className="mt-3 text-mute">
        {c.paid} pagados · {c.reserved} pagando ahora · {c.left} libres de {c.total} · Cobrado {formatPrice(paidTotal)}
      </p>
      <div className="mt-8 grid gap-4">
        {rows.length === 0 ? <p className="text-mute">Aún no hay inscripciones.</p> : null}
        {rows.map((r) => (
          <article key={r.id} className={`rounded-2xl border p-5 ${r.status === "paid" ? "border-purple/50 bg-surface" : "border-dashed border-cyan/50 bg-surface/50"}`}>
            <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <span className={`label text-[10px] ${r.status === "paid" ? "text-lilac" : "text-cyan"}`}>{r.status === "paid" ? "Pagado" : "Pagando"}</span>
              <span className="font-display font-bold uppercase">{r.team_name ?? (r.mode === "pareja" ? "Pareja" : "Individual")}</span>
              <span className="text-sm text-mute">
                {formatPrice(r.amount_total / 100)} · {(r.paid_at ?? r.created_at).toLocaleString("es-MX", { timeZone: "America/Chihuahua" })}
              </span>
              {r.customer_email ? <span className="text-sm text-mute">{r.customer_email}</span> : null}
            </header>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {r.members.map((m) => (
                <li key={m.whatsapp} className="rounded-xl bg-void/70 p-3 text-sm">
                  <p className="font-semibold">{m.name}</p>
                  <a className="text-lilac underline-offset-2 hover:underline" href={`https://wa.me/52${m.whatsapp}`} target="_blank" rel="noreferrer">
                    +52 {formatWhatsapp(m.whatsapp)}
                  </a>
                  <p className="mt-1 text-mute">{m.genres.join(" · ")}</p>
                </li>
              ))}
            </ul>
            {r.whatsapp_error ? <p className="mt-2 text-xs text-danger">WhatsApp: {r.whatsapp_error}</p> : null}
          </article>
        ))}
      </div>
    </main>
  );
}
