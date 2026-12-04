/**
 * TODO el contenido editable del portal: torneo, precio, cupo, géneros, formato y textos.
 * Los componentes y el checkout leen de aquí; nunca hardcodear copy ni precios en otro lado.
 * Marcado con `// TODO` lo que aún no está confirmado (ver ref docs/Torneo DJs F2F - Resumen.pdf).
 */

export const site = {
  name: "Torneo F2F · Fadex Labs",
  // `||` y no `??`: en Docker/Easypanel el ARG sin valor llega como "" y rompería new URL().
  // En el servidor SITE_URL se lee en runtime, así que basta con definirla en Environment.
  url: (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  description:
    "Torneo de DJs en parejas, cara a cara, en Chihuahua. 8 lugares, $5,000 MXN de premio. Inscríbete y paga en línea.",
};

export const torneo = {
  eyebrow: "Fadex Labs presenta",
  title: "Torneo F2F", // TODO: nombre oficial del torneo
  tagline: "Dos decks, cero plan.",
  city: "Chihuahua",
  prize: 5000,
  prizeNote: "Para el DJ que quede en pie",
  judges: 3,
  startLabel: "Dom 6 dic", // TODO: confirmar fecha y sede del arranque
  facts: [
    { k: "8", v: "DJs" },
    { k: "4", v: "Parejas" },
    { k: "3", v: "Jueces" },
  ],
};

export const currency = "mxn";

/** Una inscripción = un integrante. Pago por pareja = 2 inscripciones. */
export const inscripcion = {
  price: 10, // pesos por integrante · TODO: TEMPORAL para validar en producción, regresar a 200
  capacity: 8, // lugares (integrantes), no parejas
  /** Stripe exige ≥30 min de vida a la sesión; el lugar queda apartado un poco más. */
  checkoutMinutes: 30,
  holdMinutes: 35,
};

export const formatPrice = (pesos: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(pesos);

export const genres = [
  "House",
  "Tech House",
  "Techno",
  "Hard Techno",
  "Melodic",
  "Afro House",
  "Minimal",
  "Trance",
  "Psytrance",
  "Drum & Bass",
  "Dubstep",
  "Hip-Hop",
  "Reggaetón",
  "Open Format",
] as const;
export const MAX_GENRES = 4;

export const formato = [
  { fase: "Fase 1", title: "4 parejas", detail: "Se eliminan 2." },
  { fase: "Fase 2", title: "2 parejas", detail: "Se elimina 1." },
  { fase: "Final", title: "La que queda", detail: "Un solo DJ se lleva los $5,000." },
];

export const reglas = [
  "Se compite en parejas ya formadas, cara a cara: dos decks, cero plan.",
  "Sin restricción de género: toca lo que te mueve.",
  "Cada fase es en un venue distinto de Chihuahua.",
  "3 jueces deciden quién avanza en cada duelo.",
  `La inscripción es por integrante: ${formatPrice(inscripcion.price)}. Si pagan por separado, usen el mismo nombre de equipo.`,
  "Reglas completas, jueces, fechas y sedes te llegan por WhatsApp al inscribirte.", // TODO: publicar reglas al confirmarlas
];

export const copy = {
  modeSolo: { label: "Individual", hint: "Pagas solo tu lugar" },
  modePair: { label: "Pareja", hint: "Pagas los 2 lugares" },
  pairNeedsTwo: "Solo queda 1 lugar: paga individual.",
  soldOut: "Cupo lleno. Los 8 lugares ya están tomados.",
  holdNote: "Al pagar apartamos tu lugar 30 min. Si cancelas, se libera al instante.",
  secure: "Pago seguro con Stripe · tarjeta, Apple Pay o Google Pay",
  whatsappHelp: "Ahí te mandamos la confirmación, reglas y horarios.",
  teamHelp: "Si tu pareja paga por separado, usen el mismo nombre.",
  /** WhatsApp de confirmación a cada integrante (Evolution API). */
  whatsappConfirm: (name: string, team: string | null) =>
    `🔥 ${name}, tu lugar en el *Torneo F2F* está confirmado${team ? ` con *${team}*` : ""}.\n\n` +
    `Premio: $5,000 MXN · 8 DJs · 4 parejas · 3 jueces.\n` +
    `Pronto te mandamos por aquí las reglas, horarios y sede de la Fase 1.\n\n` +
    `Dos decks, cero plan. — Fadex Labs`,
};

export const brand = {
  logo: "/brand/fadex-labs-logo.png", // archivo original de la guía de identidad: NO modificar
  logoBg: "#0e0a18", // fondo propio del PNG; la placa del logo usa este mismo color
  signature: "Tu idea. En línea.",
};
