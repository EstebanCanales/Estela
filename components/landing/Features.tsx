"use client";

import { useState } from "react";

const CARDS = [
  { t: "Sesiones", head: "Cada conversación, completa", body: "Guarda los mensajes con fecha y la IA de donde llegaron. Puedes volver a cualquier sesión y ver qué salió de ella.", icon: "▤" },
  { t: "Hechos", head: "Lo importante, sin repetirse", body: "Genio extrae datos concretos y los mantiene al día. Si cambias de trabajo, el recuerdo viejo se cierra y el nuevo toma su lugar.", icon: "◆" },
  { t: "Archivos", head: "Documentos que se pueden consultar", body: "Sube PDFs, notas o código. Se parten en fragmentos buscables para que tu IA cite solo la parte que necesita.", icon: "▧" },
  { t: "Servidor MCP", head: "Claude, ChatGPT y Cursor, directo", body: "Conecta tu IA con una URL. Tendrá herramientas para recordar, buscar y olvidar sin que copies nada.", icon: "⌁" },
  { t: "API", head: "Para tu propio agente", body: "Llaves por proyecto y endpoints simples para guardar sesiones y pedir contexto desde tu backend.", icon: "{ }" },
  { t: "Privacidad", head: "Tuya, siempre", body: "La memoria de cada cuenta está aislada. Ves todo lo que se guardó, lo corriges o lo borras cuando quieras.", icon: "◎" },
];

export default function Features() {
  const [open, setOpen] = useState(1);
  return (
    <section id="funciones" className="border-t border-[var(--line)]" aria-labelledby="features-title">
      <div className="gx-wrap border-x border-[var(--line)] px-6 pb-24 pt-24 md:px-10">
        <div className="gx-reveal mx-auto mb-14 max-w-[640px] text-center">
          <h2 id="features-title" className="gx-h2">
            <s className="text-[var(--dim)] decoration-[2px]">Una</s> Unas cuantas cosas más
          </h2>
          <p className="mt-5 text-[16px] leading-[1.6] text-[var(--mute)]">
            Todo lo que necesita una memoria para que tu IA trabaje contigo y no desde cero.
          </p>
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
              <span className="gx-card__icon gx-mono">{c.icon}</span>
              <span className="gx-card__body block">
                <span className="block text-[22px] leading-[1.15] tracking-[-0.02em] text-[var(--alabaster)]">{c.head}</span>
                <span className="mt-3 block max-w-[38ch] text-[14px] leading-[1.55] text-[var(--mute)]">{c.body}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
