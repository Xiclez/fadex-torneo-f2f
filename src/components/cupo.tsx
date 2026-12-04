"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Cupo } from "@/lib/registro";

/**
 * Cupo en vivo: el servidor manda el valor inicial y el cliente consulta /api/cupo
 * cada 6 s (y al volver a la pestaña). Lo comparten la barra, el bracket y el formulario.
 */

type CupoState = Cupo & { refresh: () => void; live: boolean };
const Ctx = createContext<CupoState | null>(null);

export function CupoProvider({ initial, children }: { initial: Cupo; children: React.ReactNode }) {
  const [cupo, setCupo] = useState(initial);
  const [live, setLive] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/cupo", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      setCupo((await res.json()) as Cupo);
      setLive(true);
    } catch {
      setLive(false);
    }
  }, []);

  useEffect(() => {
    const id = setInterval(() => !document.hidden && refresh(), 6000);
    const onVis = () => !document.hidden && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [refresh]);

  return <Ctx.Provider value={{ ...cupo, refresh, live }}>{children}</Ctx.Provider>;
}

export function useCupo() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCupo fuera de CupoProvider");
  return v;
}

/** Número que rueda cuando cambia. */
export function RollingNumber({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`relative inline-flex overflow-hidden tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "-100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function LiveDot({ live = true }: { live?: boolean }) {
  return <span aria-hidden className={`inline-block size-2 rounded-full ${live ? "live-dot bg-cyan shadow-[0_0_10px_var(--color-cyan)]" : "bg-mute"}`} />;
}

/** Píldora compacta: "● 6/8 lugares". */
export function CupoPill() {
  const { left, total, live } = useCupo();
  return (
    <a
      href="#cupo"
      className="label inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface/80 px-3.5 text-[10px] text-snow backdrop-blur hover:border-purple"
      aria-label={`${left} de ${total} lugares disponibles`}
    >
      <LiveDot live={live} />
      {left > 0 ? (
        <span>
          <RollingNumber value={left} />/{total} <span className="hidden sm:inline">lugares</span>
        </span>
      ) : (
        <span>Cupo lleno</span>
      )}
    </a>
  );
}
