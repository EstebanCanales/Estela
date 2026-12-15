"use client";

import { useState } from "react";

const CARDS = [
  { t: "Sesiones", head: "Cada chat, completo.", body: "Con fecha y origen.", pts: ["Historial por IA", "Vuelve a cualquier sesión"] },
  { t: "Hechos", head: "Lo importante. Al día.", body: "Sin duplicados.", pts: ["Se actualiza solo", "Sabe desde cuándo es cierto"] },
  { t: "Archivos", head: "Tus documentos, citables.", body: "PDF, notas, código.", pts: ["Búsqueda por sentido", "Cita solo lo necesario"] },
  { t: "MCP", head: "Una URL. Listo.", body: "Claude, ChatGPT, Cursor.", pts: ["Recordar", "Buscar", "Olvidar"] },
  { t: "API", head: "Para tu agente.", body: "Llaves por proyecto.", pts: ["Guardar sesiones", "Pedir contexto"] },
  { t: "Privada", head: "Tuya. Siempre.", body: "Aislada por cuenta.", pts: ["Ver", "Corregir", "Borrar"] },
];

export default function Features() {
  const [open, setOpen] = useState(1);
  return (
    <section id="funciones" className="border-t border-[var(--line)]" aria-labelledby="features-title">
      <div className="gx-wrap border-x border-[var(--line)] px-6 pb-24 pt-24 md:px-10">
        <div className="gx-reveal mx-auto mb-14 max-w-[640px] text-center">
          <h2 id="features-title" className="gx-h2">
            Todo lo que
            <br />
            <span className="gx-quiet">una memoria necesita.</span>
          </h2>
        </div>
        <div className="gx-cards gx-reveal" role="list">
          {CARDS.map((c, i) => (
            <button
              key={c.t}
              type="button"
              role="listitem"
              className="gx-card"
              data-open={open === i}
              aria-expanded={open === i}
              onMouseEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              onClick={() => setOpen(i)}
            >
              <span className="gx-card__title">{c.t}</span>
              <span className="gx-card__head gx-mono gx-label">{c.t}</span>
              <span className="gx-card__icon gx-num">{String(i + 1).padStart(2, "0")}</span>
              <span className="gx-card__body block">
                <span className="block text-[22px] leading-[1.15] tracking-[-0.02em] text-[var(--alabaster)]">{c.head}</span>
                <span className="mt-2 block text-[14px] text-[var(--mute)]">{c.body}</span>
                <span className="mt-5 block space-y-1.5">
                  {c.pts.map((p) => (
                    <span key={p} className="gx-mono flex items-center gap-2 text-[11px] text-[var(--alabaster)]/80">
                      <span className="h-1 w-1 rounded-full bg-[var(--slate-hi)]" />
                      {p}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
