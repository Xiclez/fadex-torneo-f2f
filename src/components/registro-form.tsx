"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Loader2, Lock, Plus, User, Users, X } from "lucide-react";
import { copy, formatPrice, genres as GENRES, inscripcion, MAX_GENRES } from "@/content/torneo";
import { formatWhatsapp, normalizeWhatsapp, seatsFor, validate, type FieldErrors, type MemberInput, type Mode } from "@/lib/registro";
import { useCupo } from "@/components/cupo";

const DRAFT_KEY = "f2f-registro-v1";
const emptyMember = (): MemberInput => ({ name: "", whatsapp: "", genres: [] });

type Draft = { mode: Mode; team: string; members: MemberInput[] };

function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as Draft;
    if (!Array.isArray(d.members)) return null;
    return { mode: d.mode === "pareja" ? "pareja" : "solo", team: String(d.team ?? ""), members: [d.members[0] ?? emptyMember(), d.members[1] ?? emptyMember()] };
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------- piezas */

function Field({
  id,
  label,
  hint,
  error,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-2 text-sm font-semibold text-snow">
        {label}
        {optional ? <span className="text-xs font-normal text-mute">Opcional</span> : null}
      </label>
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p
            key="e"
            id={`${id}-msg`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-xs font-medium text-danger"
            role="alert"
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p key="h" id={`${id}-msg`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 text-xs text-mute">
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

const inputCls = (error?: string) =>
  `h-13 w-full rounded-xl border bg-void/70 px-4 text-base text-snow placeholder:text-mute/60 outline-none transition-colors focus:border-purple focus:bg-void focus:shadow-[0_0_0_4px_rgb(138_43_255/0.18)] ${
    error ? "border-danger/70" : "border-line hover:border-purple/50"
  }`;

function GenrePicker({
  id,
  value,
  onChange,
  error,
}: {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
  error?: string;
}) {
  const [adding, setAdding] = useState(false);
  const [custom, setCustom] = useState("");
  const full = value.length >= MAX_GENRES;
  const customs = value.filter((g) => !(GENRES as readonly string[]).includes(g));

  const toggle = (g: string) => onChange(value.includes(g) ? value.filter((x) => x !== g) : full ? value : [...value, g]);
  const addCustom = () => {
    const g = custom.replace(/\s+/g, " ").trim().slice(0, 30);
    if (g.length >= 2 && !value.some((v) => v.toLowerCase() === g.toLowerCase()) && !full) onChange([...value, g]);
    setCustom("");
    setAdding(false);
  };

  const chip = (active: boolean, disabled: boolean) =>
    `inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-all active:scale-95 ${
      active
        ? "border-purple bg-purple text-snow shadow-[0_0_18px_-4px_var(--color-purple)]"
        : disabled
          ? "border-line text-mute/40"
          : "border-line text-snow/90 hover:border-purple/60 hover:bg-purple/10"
    }`;

  return (
    <fieldset id={id} aria-describedby={`${id}-msg`}>
      <legend className="mb-2 flex w-full items-baseline justify-between text-sm font-semibold text-snow">
        Género(s) que vas a tocar
        <span className="text-xs font-normal text-mute tabular-nums">
          {value.length}/{MAX_GENRES}
        </span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {GENRES.map((g) => {
          const active = value.includes(g);
          return (
            <button key={g} type="button" aria-pressed={active} disabled={!active && full} onClick={() => toggle(g)} className={chip(active, !active && full)}>
              {active ? <Check className="size-3.5" aria-hidden /> : null}
              {g}
            </button>
          );
        })}
        {customs.map((g) => (
          <button key={g} type="button" aria-label={`Quitar ${g}`} onClick={() => toggle(g)} className={chip(true, false)}>
            {g} <X className="size-3.5" aria-hidden />
          </button>
        ))}
        {adding ? (
          <span className="inline-flex min-h-11 items-center gap-1 rounded-full border border-purple bg-void pl-4 pr-1">
            <input
              autoFocus
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCustom();
                }
                if (e.key === "Escape") setAdding(false);
              }}
              onBlur={() => (custom.trim() ? addCustom() : setAdding(false))}
              placeholder="¿Cuál?"
              maxLength={30}
              aria-label="Otro género"
              className="w-28 bg-transparent text-sm outline-none placeholder:text-mute/60"
            />
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={addCustom} className="grid size-9 place-items-center rounded-full bg-purple" aria-label="Agregar género">
              <Check className="size-4" aria-hidden />
            </button>
          </span>
        ) : (
          <button type="button" disabled={full} onClick={() => setAdding(true)} className={`${chip(false, full)} border-dashed`}>
            <Plus className="size-3.5" aria-hidden /> Otro
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {error ? (
          <motion.p id={`${id}-msg`} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-xs font-medium text-danger" role="alert">
            {error}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </fieldset>
  );
}

function MemberCard({
  index,
  value,
  onChange,
  errors,
  touch,
}: {
  index: number;
  value: MemberInput;
  onChange: (m: MemberInput) => void;
  errors: FieldErrors;
  touch: (key: string) => void;
}) {
  const p = `m${index}`;
  const done = value.name.trim().length >= 2 && normalizeWhatsapp(value.whatsapp).length === 10 && value.genres.length > 0;
  return (
    <div className="relative overflow-hidden rounded-3xl border border-line bg-surface/80 p-5 sm:p-7">
      <div className="absolute inset-x-0 top-0 glow-line" aria-hidden />
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`grid size-10 place-items-center rounded-full border font-display text-sm font-bold transition-colors ${
              done ? "border-purple bg-purple text-snow" : "border-line text-lilac"
            }`}
          >
            {done ? <Check className="size-4" aria-hidden /> : index + 1}
          </span>
          <div>
            <p className="label text-[10px] text-lilac">Integrante {index + 1}</p>
            <p className="font-display text-base font-bold uppercase">{index === 0 ? "Tus datos" : "Tu pareja"}</p>
          </div>
        </div>
        <span className="font-display text-sm font-bold text-mute">{formatPrice(inscripcion.price)}</span>
      </div>

      <div className="grid gap-5">
        <Field id={`${p}-name`} label="Nombre o nombre de DJ" error={errors[`${p}.name`]}>
          <input
            id={`${p}-name`}
            className={inputCls(errors[`${p}.name`])}
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
            onBlur={() => touch(`${p}.name`)}
            autoComplete={index === 0 ? "name" : "off"}
            placeholder={index === 0 ? "Ej. DJ Nova" : "Ej. Mía Beats"}
            maxLength={50}
            aria-invalid={Boolean(errors[`${p}.name`])}
            aria-describedby={`${p}-name-msg`}
          />
        </Field>

        <Field id={`${p}-wa`} label="WhatsApp" hint={index === 0 ? copy.whatsappHelp : undefined} error={errors[`${p}.whatsapp`]}>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-display text-sm text-lilac">+52</span>
            <input
              id={`${p}-wa`}
              className={`${inputCls(errors[`${p}.whatsapp`])} pl-14 tabular-nums tracking-wide`}
              value={formatWhatsapp(normalizeWhatsapp(value.whatsapp).slice(0, 10))}
              onChange={(e) => onChange({ ...value, whatsapp: normalizeWhatsapp(e.target.value).slice(0, 10) })}
              onBlur={() => touch(`${p}.whatsapp`)}
              inputMode="numeric"
              autoComplete={index === 0 ? "tel-national" : "off"}
              placeholder="614 123 4567"
              aria-invalid={Boolean(errors[`${p}.whatsapp`])}
              aria-describedby={`${p}-wa-msg`}
            />
          </div>
        </Field>

        <GenrePicker
          id={`${p}-genres`}
          value={value.genres}
          onChange={(g) => {
            onChange({ ...value, genres: g });
            touch(`${p}.genres`);
          }}
          error={errors[`${p}.genres`]}
        />
      </div>
    </div>
  );
}

/** El switch individual / pareja: un solo control; el pulgar (layoutId) se desliza al lado activo. */
function ModeSwitch({ mode, onChange, pairDisabled }: { mode: Mode; onChange: (m: Mode) => void; pairDisabled: boolean }) {
  const pair = mode === "pareja";
  const side = (m: Mode, Icon: typeof User, title: string, hint: string, price: number) => (
    <span className={`relative flex flex-1 items-center gap-3 rounded-xl px-4 py-3.5 text-left transition-colors sm:px-5 ${mode === m ? "text-snow" : "text-mute"}`}>
      {mode === m ? (
        <motion.span
          layoutId="mode-thumb"
          aria-hidden
          className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple to-[#6a1fd6] shadow-[0_0_30px_-6px_var(--color-purple)]"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
      ) : null}
      <Icon className="relative size-5 shrink-0" aria-hidden />
      <span className="relative min-w-0">
        <span className="block font-display text-sm font-bold uppercase tracking-wider">{title}</span>
        <span className="block truncate text-xs opacity-80">{hint}</span>
      </span>
      <span className="relative ml-auto font-display text-sm font-bold">{formatPrice(price)}</span>
    </span>
  );
  return (
    <div>
      <p className="mb-3 text-sm font-semibold">¿Cómo quieres pagar?</p>
      <button
        type="button"
        role="switch"
        aria-checked={pair}
        aria-label="Pagar por pareja (2 inscripciones)"
        onClick={() => (pair || !pairDisabled) && onChange(pair ? "solo" : "pareja")}
        className="flex w-full flex-col gap-1 rounded-2xl border border-line bg-void/70 p-1.5 hover:border-purple/50 sm:flex-row"
      >
        {side("solo", User, copy.modeSolo.label, copy.modeSolo.hint, inscripcion.price)}
        {side("pareja", Users, copy.modePair.label, copy.modePair.hint, inscripcion.price * 2)}
      </button>
      {pairDisabled && !pair ? <p className="mt-2 text-xs text-cyan">{copy.pairNeedsTwo}</p> : null}
    </div>
  );
}

/* ---------------------------------------------------------------- form */

export function RegistroForm() {
  const { left, refresh } = useCupo();
  const [mode, setMode] = useState<Mode>("solo");
  const [team, setTeam] = useState("");
  const [members, setMembers] = useState<MemberInput[]>([emptyMember(), emptyMember()]);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const hydrated = useRef(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLFormElement>(null);
  const [showBar, setShowBar] = useState(false);

  // Borrador: si vuelves de Stripe o recargas, no pierdes lo escrito.
  useEffect(() => {
    const d = loadDraft();
    if (d) {
      /* eslint-disable react-hooks/set-state-in-effect -- restaurar el borrador una sola vez al montar */
      setMode(d.mode);
      setTeam(d.team);
      setMembers(d.members);
      /* eslint-enable react-hooks/set-state-in-effect */
    }
    hydrated.current = true;
  }, []);
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ mode, team, members }));
    } catch {}
  }, [mode, team, members]);

  // Barra fija en móvil: visible dentro del formulario mientras el resumen no está en pantalla.
  useEffect(() => {
    const form = sectionRef.current;
    const summary = summaryRef.current;
    if (!form || !summary) return;
    let inForm = false;
    let inSummary = false;
    const update = () => setShowBar(inForm && !inSummary);
    const a = new IntersectionObserver(([e]) => ((inForm = e.isIntersecting), update()), { rootMargin: "0px 0px -30% 0px" });
    const b = new IntersectionObserver(([e]) => ((inSummary = e.isIntersecting), update()));
    a.observe(form);
    b.observe(summary);
    return () => {
      a.disconnect();
      b.disconnect();
    };
  }, []);

  const seats = seatsFor(mode);
  const total = inscripcion.price * seats;
  const soldOut = left <= 0;
  const notEnough = seats > left && !soldOut;

  const check = useMemo(() => validate({ mode, team, members }), [mode, team, members]);
  const liveErrors: FieldErrors = check.ok ? {} : check.errors;
  const shown: FieldErrors = { ...serverErrors };
  for (const [k, v] of Object.entries(liveErrors)) if (submitted || touched.has(k)) shown[k] = shown[k] ?? v;

  const touch = (key: string) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key)));
  const setMember = (i: number, m: MemberInput) => {
    setMembers((list) => list.map((x, j) => (j === i ? m : x)));
    setServerErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(next)) if (k.startsWith(`m${i}.`)) delete next[k];
      return next;
    });
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setFormError(null);
    if (soldOut || notEnough) return;
    if (!check.ok) {
      const first = Object.keys(check.errors)[0];
      const [m, field] = first.split(".");
      const el = document.getElementById(`${m}-${field === "whatsapp" ? "wa" : field}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (el instanceof HTMLInputElement) el.focus({ preventScroll: true });
      return;
    }
    setSending(true);
    try {
      const res = await fetch("/api/registro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, team, members: members.slice(0, seats) }),
      });
      const data = (await res.json()) as { url?: string; error?: string; errors?: FieldErrors };
      if (res.ok && data.url) {
        window.location.assign(data.url);
        return; // queda en "Abriendo pago…" hasta que Stripe cargue
      }
      setServerErrors(data.errors ?? {});
      setFormError(data.error ?? "Algo salió mal. Intenta de nuevo.");
      refresh();
    } catch {
      setFormError("Sin conexión. Revisa tu internet e intenta de nuevo.");
    }
    setSending(false);
  }

  const payLabel = soldOut ? "Cupo lleno" : notEnough ? "Cambia a individual" : `Pagar ${formatPrice(total)}`;
  const payDisabled = sending || soldOut || notEnough;

  return (
    <form id="registro-form" ref={sectionRef} onSubmit={onSubmit} noValidate className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="grid gap-6 lg:col-span-7">
        <ModeSwitch mode={mode} onChange={setMode} pairDisabled={left < 2} />

        <Field id="team" label="Nombre del equipo" hint={copy.teamHelp} optional>
          <input id="team" className={inputCls()} value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Ej. Los Sincronizados" maxLength={40} autoComplete="off" aria-describedby="team-msg" />
        </Field>

        <MemberCard index={0} value={members[0]} onChange={(m) => setMember(0, m)} errors={shown} touch={touch} />

        <AnimatePresence initial={false}>
          {mode === "pareja" ? (
            <motion.div
              key="m2"
              initial={{ opacity: 0, height: 0, y: -12 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -12 }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
              className="overflow-hidden"
            >
              <MemberCard index={1} value={members[1]} onChange={(m) => setMember(1, m)} errors={shown} touch={touch} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Resumen: columna fija en escritorio, al final en móvil */}
      <div className="lg:col-span-5">
        <div ref={summaryRef} className="relative overflow-hidden rounded-3xl border border-purple/40 bg-surface p-6 sm:p-7 lg:sticky lg:top-24">
          <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-purple/25 blur-3xl" aria-hidden />
          <p className="label text-[10px] text-lilac">Resumen</p>
          <ul className="mt-5 grid gap-3">
            {members.slice(0, seats).map((m, i) => (
              <motion.li layout key={i} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line font-display text-[10px] text-lilac">{i + 1}</span>
                  <span className="truncate">{m.name.trim() || `Integrante ${i + 1}`}</span>
                </span>
                <span className="font-display tabular-nums text-mute">{formatPrice(inscripcion.price)}</span>
              </motion.li>
            ))}
          </ul>
          <div className="my-5 glow-line" aria-hidden />
          <div className="flex items-end justify-between">
            <span className="text-sm text-mute">
              Total · {seats} {seats === 1 ? "inscripción" : "inscripciones"}
            </span>
            <span className="font-display text-4xl font-black tabular-nums">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={total} className="inline-block" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -14, opacity: 0 }}>
                  {formatPrice(total)}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>

          <AnimatePresence>
            {formError || soldOut || notEnough ? (
              <motion.p
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={`mt-5 rounded-xl border px-4 py-3 text-sm ${formError ? "border-danger/50 bg-danger/10 text-snow" : "border-cyan/40 bg-cyan/5 text-cyan"}`}
                role="alert"
              >
                {formError ?? (soldOut ? copy.soldOut : copy.pairNeedsTwo)}
              </motion.p>
            ) : null}
          </AnimatePresence>

          <button
            type="submit"
            disabled={payDisabled}
            className="group mt-6 flex min-h-15 w-full items-center justify-center gap-3 rounded-2xl bg-purple px-6 font-display text-base font-bold uppercase tracking-wider text-snow shadow-[0_10px_40px_-10px_var(--color-purple)] transition-all hover:bg-[#9b47ff] hover:shadow-[0_10px_50px_-6px_var(--color-purple)] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-surface-2 disabled:text-mute disabled:shadow-none"
          >
            {sending ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden /> Abriendo pago…
              </>
            ) : (
              <>
                {payLabel}
                {!payDisabled ? <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden /> : null}
              </>
            )}
          </button>
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-mute">
            <Lock className="mt-0.5 size-3.5 shrink-0 text-lilac" aria-hidden />
            <span>
              {copy.secure}. {copy.holdNote}
            </span>
          </p>
        </div>
      </div>

      {/* Barra fija en móvil */}
      <AnimatePresence>
        {showBar ? (
          <motion.div
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            exit={{ y: "110%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-void/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden"
          >
            <div className="mx-auto flex max-w-xl items-center gap-4">
              <div className="min-w-0">
                <p className="text-[11px] text-mute">
                  {seats} {seats === 1 ? "inscripción" : "inscripciones"}
                </p>
                <p className="font-display text-xl font-black tabular-nums">{formatPrice(total)}</p>
              </div>
              <button
                type="submit"
                disabled={payDisabled}
                className="ml-auto flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-purple px-5 font-display text-sm font-bold uppercase tracking-wider disabled:bg-surface-2 disabled:text-mute"
              >
                {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {sending ? "Abriendo…" : soldOut ? "Cupo lleno" : notEnough ? "Solo 1 lugar" : "Pagar"}
                {!payDisabled && !sending ? <ArrowRight className="size-4" aria-hidden /> : null}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </form>
  );
}
