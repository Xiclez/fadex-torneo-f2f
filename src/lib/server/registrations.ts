import Stripe from "stripe";
import type { Sql, TransactionSql } from "postgres";
import { inscripcion } from "@/content/torneo";
import type { Cupo, Member, Registro } from "@/lib/registro";
import { seatsFor } from "@/lib/registro";
import { db, dbConfigured } from "@/lib/server/db";

/**
 * Ciclo de vida (igual que las órdenes de Trascendental):
 *   POST /api/registro → registro 'pending' (aparta lugares hasta expires_at) → Stripe Checkout
 *   webhook checkout.session.completed / página /gracias → fulfillSession → 'paid' (idempotente)
 *   webhook checkout.session.expired → 'expired' · /cancelado → 'canceled' (libera el lugar al instante)
 * El cupo se consume con registros pagados + checkouts pendientes no expirados, bajo un advisory lock.
 */



type Q = Sql | TransactionSql;

async function seatCounts(sql: Q) {
  const [r] = await sql<{ paid: number; reserved: number }[]>`
    select
      coalesce(sum(seats) filter (where status = 'paid'), 0)::int as paid,
      coalesce(sum(seats) filter (where status = 'pending' and expires_at > now()), 0)::int as reserved
    from registrations`;
  return r;
}

const toCupo = ({ paid, reserved }: { paid: number; reserved: number }): Cupo => {
  const total = inscripcion.capacity;
  return { total, paid: Math.min(paid, total), reserved: Math.min(reserved, total - Math.min(paid, total)), left: Math.max(0, total - paid - reserved) };
};

/** Cupo en vivo. Sin base de datos devuelve el cupo completo (el checkout igual se niega). */
export async function cupo(): Promise<Cupo> {
  if (!dbConfigured()) return toCupo({ paid: 0, reserved: 0 });
  return toCupo(await seatCounts(db()));
}

export class RegistroError extends Error {
  constructor(
    message: string,
    readonly status = 409,
    readonly field?: string,
  ) {
    super(message);
  }
}

/** Aparta los lugares y guarda el registro antes de mandar a Stripe. Lanza RegistroError. */
export async function createPending(reg: Registro) {
  const seats = seatsFor(reg.mode);
  const amount = inscripcion.price * seats * 100;
  return db().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(2026120)`;
    const { left } = toCupo(await seatCounts(tx));
    if (left <= 0) throw new RegistroError("El cupo ya está lleno.");
    if (seats > left) throw new RegistroError("Solo queda 1 lugar: cambia a pago individual.");

    // Un WhatsApp no puede inscribirse dos veces (pagado o con un pago en curso).
    const numbers = reg.members.map((m) => m.whatsapp);
    const taken = await tx<{ whatsapp: string; status: string }[]>`
      select m->>'whatsapp' as whatsapp, r.status
      from registrations r, jsonb_array_elements(r.members) m
      where m->>'whatsapp' in ${tx(numbers)}
        and (r.status = 'paid' or (r.status = 'pending' and r.expires_at > now()))`;
    if (taken.length) {
      const i = numbers.indexOf(taken[0].whatsapp);
      throw new RegistroError(
        taken[0].status === "paid" ? "Este WhatsApp ya está inscrito." : "Este WhatsApp tiene un pago en curso. Termínalo o espera unos minutos.",
        409,
        `m${i}.whatsapp`,
      );
    }

    const [row] = await tx<{ id: string }[]>`
      insert into registrations (mode, seats, team_name, members, amount_total, expires_at)
      values (${reg.mode}, ${seats}, ${reg.team}, ${tx.json(reg.members)}, ${amount},
              now() + make_interval(mins => ${inscripcion.holdMinutes}))
      returning id`;
    return row.id;
  });
}

export async function attachSession(id: string, sessionId: string) {
  await db()`update registrations set stripe_session_id = ${sessionId} where id = ${id}`;
}

/** Libera un registro pendiente. Devuelve el session id de Stripe (para expirarlo allá también). */
export async function cancelPending(id: string) {
  const [row] = await db()<{ stripe_session_id: string | null }[]>`
    update registrations set status = 'canceled' where id = ${id} and status = 'pending'
    returning stripe_session_id`;
  return row?.stripe_session_id ?? null;
}

export async function expireSession(sessionId: string) {
  await db()`update registrations set status = 'expired' where stripe_session_id = ${sessionId} and status = 'pending'`;
}

let stripeClient: Stripe | null = null;
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY no configurada");
  stripeClient ??= new Stripe(key);
  return stripeClient;
}

/**
 * Idempotente: el webhook y /gracias pueden llamarlo para la misma sesión.
 * Devuelve el id solo cuando ESTA llamada marcó el pago, para notificar una sola vez.
 * Un pago que llega después de que el lugar expiró se acepta igual (ya se cobró):
 * puede pasar de 8 y se resuelve a mano; nunca se pierde un pago.
 */
export async function fulfillSession(sessionId: string): Promise<{ paidNowId: string | null; paid: boolean }> {
  const session = await stripe().checkout.sessions.retrieve(sessionId);
  const paid = session.payment_status === "paid";
  const id = session.client_reference_id ?? session.metadata?.registration_id;
  if (!paid || !id) return { paidNowId: null, paid };

  const intent = typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
  const [row] = await db()<{ id: string }[]>`
    update registrations set
      status = 'paid', paid_at = now(),
      stripe_session_id = ${session.id},
      stripe_payment_intent = ${intent},
      customer_email = ${session.customer_details?.email ?? null},
      amount_total = ${session.amount_total ?? 0}
    where id = ${id} and status <> 'paid'
    returning id`;
  return { paidNowId: row?.id ?? null, paid };
}

export type RegistrationRow = {
  id: string;
  status: string;
  mode: "solo" | "pareja";
  seats: number;
  team_name: string | null;
  members: Member[];
  amount_total: number;
  customer_email: string | null;
  paid_at: Date | null;
  created_at: Date;
  whatsapp_sent_at: Date | null;
  whatsapp_error: string | null;
};

export async function getRegistration(id: string) {
  const [r] = await db()<RegistrationRow[]>`select * from registrations where id = ${id}`;
  return r ?? null;
}

export async function listRegistrations() {
  return db()<RegistrationRow[]>`
    select * from registrations
    where status = 'paid' or (status = 'pending' and expires_at > now())
    order by status = 'paid' desc, coalesce(paid_at, created_at)`;
}
