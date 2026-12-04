import postgres, { type Sql } from "postgres";

/**
 * Postgres (mismo patrón que Trascendental). Un pool por proceso, guardado en globalThis
 * para que el hot reload de `next dev` no abra uno nuevo. Solo servidor.
 */

const globalForDb = globalThis as unknown as { __f2fSql?: Sql };

export const dbConfigured = () => Boolean(process.env.DATABASE_URL);

export function db(): Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL no está configurada");
  globalForDb.__f2fSql ??= postgres(url, {
    max: 5,
    idle_timeout: 30,
    prepare: process.env.DATABASE_PREPARE !== "false",
    onnotice: () => {},
  });
  return globalForDb.__f2fSql;
}

/** Esquema idempotente. Corre una vez al arrancar desde src/instrumentation.ts. */
const SCHEMA = /* sql */ `
create table if not exists registrations (
  id                    uuid primary key default gen_random_uuid(),
  status                text not null default 'pending'
                          check (status in ('pending', 'paid', 'expired', 'canceled')),
  mode                  text not null check (mode in ('solo', 'pareja')),
  seats                 integer not null check (seats in (1, 2)),
  team_name             text,
  -- [{ name, whatsapp (10 dígitos), genres: [] }]
  members               jsonb not null,
  amount_total          integer not null, -- centavos
  stripe_session_id     text unique,
  stripe_payment_intent text,
  customer_email        text,
  expires_at            timestamptz,
  paid_at               timestamptz,
  whatsapp_sent_at      timestamptz,
  whatsapp_error        text,
  created_at            timestamptz not null default now()
);
create index if not exists registrations_status_idx on registrations (status, expires_at);
`;

export async function migrate() {
  if (!dbConfigured()) {
    console.warn("[db] DATABASE_URL ausente — registro y cupo deshabilitados.");
    return;
  }
  await db().unsafe(SCHEMA);
  console.log("[db] esquema listo");
}
