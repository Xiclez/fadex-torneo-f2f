"use client";

import { Disc3, Trophy } from "lucide-react";
import { motion } from "motion/react";
import { formato, formatPrice, torneo } from "@/content/torneo";
import { LiveDot, RollingNumber, useCupo } from "@/components/cupo";

type SlotState = "paid" | "held" | "free";

function Slot({ state, n }: { state: SlotState; n: number }) {
  const styles = {
    paid: "border-purple bg-purple/20 text-snow shadow-[0_0_24px_-6px_var(--color-purple)]",
    held: "border-cyan/70 border-dashed bg-cyan/5 text-cyan hold-breathe",
    free: "border-line bg-surface text-mute",
  }[state];
  const label = { paid: "Inscrito", held: "En pago", free: "Libre" }[state];
  return (
    <motion.div
      layout
      className={`flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2.5 transition-colors duration-500 ${styles}`}
      aria-label={`Lugar ${n}: ${label}`}
    >
      <Disc3 className={`size-5 ${state === "paid" ? "animate-[spin_3s_linear_infinite] text-lilac" : ""}`} aria-hidden />
      <span className="label text-[8px] tracking-[0.12em] sm:text-[8.5px] sm:tracking-[0.18em]">{label}</span>
    </motion.div>
  );
}

function Pair({ index, states }: { index: number; states: SlotState[] }) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-line bg-surface/60 p-2 sm:p-2.5">
      <p className="label mb-2 text-center text-[9px] text-mute">Pareja {index + 1}</p>
      <div className="flex gap-2">
        <Slot state={states[0]} n={index * 2 + 1} />
        <Slot state={states[1]} n={index * 2 + 2} />
      </div>
    </div>
  );
}

export function CupoSection() {
  const { total, paid, reserved, left, live } = useCupo();
  const states: SlotState[] = Array.from({ length: total }, (_, i) => (i < paid ? "paid" : i < paid + reserved ? "held" : "free"));
  const pairs = Array.from({ length: total / 2 }, (_, i) => states.slice(i * 2, i * 2 + 2));
  const pct = ((paid + reserved) / total) * 100;

  return (
    <section id="cupo" className="relative scroll-mt-20 px-4 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <p className="label flex items-center gap-2 text-[11px] text-cyan">
            <LiveDot live={live} /> Cupo en vivo
          </p>
          <h2 className="mt-5 font-display text-3xl font-bold uppercase leading-tight sm:text-4xl">
            {left > 0 ? "Quedan" : "Cupo"}
            <br />
            {left > 0 ? (
              <span className="flex items-baseline gap-3">
                <RollingNumber value={left} className="text-gradient text-[clamp(5rem,16vw,9rem)] font-black leading-none" />
                <span className="text-xl text-mute sm:text-2xl">/ {total} lugares</span>
              </span>
            ) : (
              <span className="text-gradient text-[clamp(3rem,10vw,5.5rem)] font-black leading-none">lleno</span>
            )}
          </h2>

          <div className="mt-8 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={paid + reserved} aria-valuemin={0} aria-valuemax={total} aria-label="Lugares tomados">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-purple via-purple to-cyan"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ type: "spring", stiffness: 80, damping: 20 }}
            />
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-mute">
            <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm bg-purple" /> Inscritos · {paid}</li>
            <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm border border-dashed border-cyan" /> Pagando ahora · {reserved}</li>
            <li className="flex items-center gap-2"><span className="size-2.5 rounded-sm border border-line" /> Libres · {left}</li>
          </ul>
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-mute">
            8 DJs, 4 parejas. Cada pago aparta su lugar al instante; si no se completa en 30 min, se libera.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="grid gap-4">
            {[0, 1].map((duel) => (
              <div key={duel} className="relative flex items-center gap-2 sm:gap-3">
                <Pair index={duel * 2} states={pairs[duel * 2]} />
                <span className="label shrink-0 rounded-full border border-magenta/40 px-1.5 py-1 text-[9px] tracking-[0.1em] text-magenta sm:px-3 sm:text-[10px]">VS</span>
                <Pair index={duel * 2 + 1} states={pairs[duel * 2 + 1]} />
              </div>
            ))}
          </div>

          <ol className="mt-8 grid gap-3 sm:grid-cols-3">
            {formato.map((f, i) => (
              <li
                key={f.fase}
                className={`relative rounded-2xl border p-4 ${i === formato.length - 1 ? "border-purple/60 bg-purple/10" : "border-line bg-surface/60"}`}
              >
                <p className="label text-[10px] text-lilac">{f.fase}</p>
                <p className="mt-2 font-display text-base font-bold uppercase">{f.title}</p>
                <p className="mt-1 text-sm text-mute">{f.detail}</p>
                {i === formato.length - 1 ? (
                  <p className="mt-3 flex items-center gap-2 font-display text-xl font-black">
                    <Trophy className="size-5 text-lilac" aria-hidden /> {formatPrice(torneo.prize)}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
