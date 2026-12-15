"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import BrainField from "./BrainField";
import DotGrid from "./DotGrid";

// Ejemplos de lo que Genio guarda; rotan debajo del contador
const SAMPLES = [
  "prefiere respuestas cortas",
  "su tienda vende café de Tarrazú",
  "el lanzamiento es el 12 de marzo",
  "trabaja con Next.js y Postgres",
  "su clienta principal se llama Ana",
  "no le gustan los correos largos",
];


export default function Hero() {
  const [count, setCount] = useState(0);
  const [sample, setSample] = useState(0);
  const onCount = useCallback((n: number) => setCount(n), []);

  useEffect(() => {
    const id = setInterval(() => setSample((s) => (s + 1) % SAMPLES.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <section id="inicio" className="relative overflow-hidden pt-20" aria-labelledby="hero-title">
      <div className="absolute inset-0 opacity-90">
        <DotGrid gap={24} />
      </div>
      <div className="gx-wrap relative grid min-h-[calc(100svh-80px)] grid-rows-[1fr_auto] border-x border-[var(--line)]">
        <div className="relative grid items-center gap-6 py-10 lg:grid-cols-[1fr_1.05fr]">
          <div className="relative z-10 px-6 md:px-10">
            <p className="mb-8 inline-flex items-center gap-2 rounded-full border border-[var(--line-2)] bg-[#0d0e10]/80 py-1.5 pl-1.5 pr-3 text-[12px] text-[var(--mute)] backdrop-blur">
              <span className="rounded-full bg-[var(--alabaster)] px-2 py-0.5 font-[family-name:var(--mono)] text-[10px] uppercase tracking-[.06em] text-[var(--onyx)]">Nuevo</span>
              Memoria para cualquier IA
            </p>
            <h1 id="hero-title" className="gx-h1">
              Tu IA ya no
              <br />
              <span className="gx-quiet">empieza de&nbsp;cero.</span>
            </h1>
            <p className="mt-7 max-w-[30ch] text-[18px] leading-[1.5] text-[var(--mute)]">
              Una sola memoria. Todas tus IAs la comparten.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link href="/login" className="gx-chrome">
                Empezar gratis
                <Arrow />
              </Link>
              <a href="#conectar" className="gx-ghost">
                Conectar por MCP
                <Arrow />
              </a>
            </div>
          </div>

          <div className="relative -mx-6 h-[56svh] min-h-[380px] md:mx-0 lg:h-[80svh]">
            <div className="absolute inset-0 mix-blend-screen">
              <BrainField onCount={onCount} />
            </div>
            <div className="pointer-events-none absolute bottom-6 right-6 text-right md:right-10">
              <p className="gx-mono gx-label">Recuerdos</p>
              <p className="mt-1 font-[family-name:var(--mono)] text-[28px] tabular-nums tracking-tight">
                {count.toLocaleString("es-CR").padStart(5, "0")}
              </p>
              <p key={sample} className="gx-mono mt-2 text-[var(--slate-hi)] [animation:gx-in_.6s_ease]">
                + {SAMPLES[sample]}
              </p>
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-6 border-t border-[var(--line)] bg-[var(--onyx)]/70 px-6 py-6 backdrop-blur md:px-10">
          <span className="gx-mono gx-label">Funciona con</span>
          <div className="flex flex-wrap items-center gap-x-10 gap-y-3 text-[15px] tracking-[-0.01em] text-[var(--mute)]">
            {["Claude", "ChatGPT", "Cursor", "Gemini", "Tu agente"].map((n) => (
              <span key={n} className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--alabaster)]" />
                {n}
              </span>
            ))}
          </div>
          <span className="gx-mono gx-label">MCP · API</span>
        </div>
      </div>
    </section>
  );
}

export function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M2 7h10M8 3l4 4-4 4" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}
