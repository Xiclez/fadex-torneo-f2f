"use client";

import { useEffect } from "react";

/** Tras un pago confirmado, borra el borrador del formulario. */
export function ClearDraft() {
  useEffect(() => {
    try {
      localStorage.removeItem("f2f-registro-v1");
    } catch {}
  }, []);
  return null;
}
