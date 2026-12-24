"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Eye } from "lucide-react";
import type { Preferencias } from "@/lib/preferencias";
import { guardarPreferencias } from "../actions";

// Pasa de la vista sencilla a la completa y al revés.
export function CambiarVista({ prefs }: { prefs: Preferencias }) {
  const router = useRouter();
  const [guardando, start] = useTransition();
  const sencilla = prefs.vista === "sencilla";
  return (
    <button type="button" className="btn secondary" disabled={guardando} onClick={() => start(async () => {
      await guardarPreferencias({ ...prefs, vista: sencilla ? "completa" : "sencilla" });
      router.refresh();
    })}>
      <Eye className="i" /> {sencilla ? "Usar vista completa" : "Usar vista sencilla"}
    </button>
  );
}
