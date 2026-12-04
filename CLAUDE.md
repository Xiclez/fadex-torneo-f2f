@AGENTS.md

# Torneo F2F — portal de registro (Fadex Labs)

Registro + pago de inscripción del torneo de DJs en parejas. Cobro técnico calcado de `../../Trascendental`
(Next.js 16 · Postgres · Stripe Checkout · webhook idempotente · Evolution API). Identidad: `../ref docs/FADEX_LABS_Guia_de_Identidad_Visual.pdf`.

## Identidad (no inventar otra)
- Negro `#0A0A0F` dominante · púrpura `#8A2BFF` acento · cian (indicadores / "en vivo") y magenta ("VS") en dosis mínimas.
- Orbitron (títulos, precios, etiquetas `.label`) · Montserrat (lectura). Tokens en `src/app/globals.css`.
- Logo: `public/brand/fadex-labs-logo.png` = archivo original extraído de la guía. NUNCA recortar, recolorear ni filtrar;
  va sobre una placa de su mismo fondo (`brand.logoBg`).

## Estructura
```
src/content/torneo.ts            TODO el copy, precio ($200/integrante), cupo (8), géneros, reglas, mensaje de WhatsApp
src/lib/registro.ts              validación compartida cliente/servidor + tipos (Cupo, Registro)
src/lib/server/registrations.ts  cupo, reserva con pg_advisory_xact_lock, Stripe, fulfillSession (idempotente)
src/lib/server/notify.ts         confirmación WhatsApp a cada integrante + aviso al organizador (opcional)
src/app/api/registro             POST → aparta lugar(es) → Checkout Session (solo tarjeta)
src/app/api/cupo                 GET cupo en vivo (el cliente consulta cada 6 s)
src/app/api/stripe/webhook       checkout.session.completed / expired
src/app/gracias | cancelado      post-pago (gracias también confirma; cancelado libera el lugar y expira la sesión)
src/app/admin                    lista de inscritos (ADMIN_PASSWORD)
src/components/                  f2f-shader (WebGL hero), cupo (contexto + polling), cupo-section (bracket), registro-form
```

## Reglas de negocio
- 1 inscripción = 1 integrante = 1 lugar. Pago en pareja = 2 lugares, $400, una sola sesión de Stripe.
- Cupo = pagados + pendientes no expirados (35 min). Un WhatsApp no puede tener dos registros activos.
- Solo tarjeta (Apple/Google Pay incluidos): sin OXXO para no apartar lugares por días.

```bash
npm run db:up && npm run dev     # Postgres local en 127.0.0.1:5433
npm run stripe:listen            # webhooks TEST → copia el whsec_ real a .env.local
```
