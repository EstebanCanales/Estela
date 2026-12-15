"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import BrainField from "./BrainField";

// Ejemplos de lo que Genio guarda; rotan debajo del contador
const SAMPLES = [
  "prefiere respuestas cortas",
  "su tienda vende café de Tarrazú",
  "el lanzamiento es el 12 de marzo",
  "trabaja con Next.js y Postgres",
  "su clienta principal se llama Ana",
  "no le gustan los correos largos",
];

const STEPS = ["Captura la sesión", "Extrae los hechos", "Conecta los recuerdos", "Recuerda cuando importa"];

export default function Hero() {
  const [count, setCount] = useState(0);
  const [sample, setSample] = useState(0);
  const onCount = useCallback((n: number) => setCount(n), []);

  useEffect(() => {
    const id = setInterval(() => setSample((s) => (s + 1) % SAMPLES.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="relative overflow-hidden pt-20" aria-labelledby="hero-title">
      <div className="gx-wrap relative grid min-h-[calc(100svh-80px)] grid-rows-[1fr_auto] border-x border-[var(--line)]">
        <div className="relative grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_1fr]">
          <div className="relative z-10 px-6 md:px-10">
            <p className="gx-mono gx-label mb-8">Memoria persistente para IA</p>
            <h1 id="hero-title" className="gx-h1">
              Tu IA ya no
              <br />
              empieza de&nbsp;cero
            </h1>
            <p className="mt-8 max-w-[34ch] text-[17px] leading-[1.55] text-[var(--mute)]">
              Genio guarda lo que le das a tu IA: datos, preferencias, archivos y cada sesión. La próxima vez que hables con
              cualquier IA, ya te conoce.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-5">
              <Link href="/login" className="gx-btn">
                Empezar gratis
              </Link>
              <span className="flex items-center gap-5">
                <span className="gx-mono gx-label">o</span>
                <a href="#conectar" className="gx-mono gx-link text-[13px] text-[var(--alabaster)]">
                  Conectar por MCP
                </a>
              </span>
            </div>
          </div>

          <div className="relative -mx-6 h-[56svh] min-h-[380px] md:mx-0 lg:h-[78svh]">
            <BrainField onCount={onCount} />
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

        <div className="grid border-t border-[var(--line)] md:grid-cols-[1fr_1fr]">
          <div className="grid gap-6 px-6 py-8 sm:grid-cols-[auto_1fr] md:px-10">
            <div>
              <p className="gx-mono gx-label mb-4">Cómo funciona</p>
              <ol className="gx-mono space-y-1.5 text-[var(--alabaster)]">
                {STEPS.map((s, i) => (
                  <li key={s}>
                    <span className="text-[var(--dim)]">0{i + 1} </span>
                    {s}
                  </li>
                ))}
              </ol>
            </div>
            <p className="gx-mono max-w-[46ch] leading-[1.7] text-[var(--mute)] sm:pl-8">
              Cada conversación se guarda completa. Al cerrarla, Genio saca los hechos importantes, actualiza lo que cambió y
              los conecta con lo que ya sabía. Cuando tu IA lo necesita, se lo da.
            </p>
          </div>
          <div className="border-t border-[var(--line)] px-6 py-8 md:border-l md:border-t-0 md:px-10">
            <p className="gx-mono gx-label mb-5">Funciona con</p>
            <div className="gx-mono grid grid-cols-2 gap-y-3 text-[var(--alabaster)] sm:grid-cols-4">
              {["Claude", "ChatGPT", "Cursor", "Tu agente"].map((n) => (
                <span key={n} className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 bg-[var(--alabaster)]" />
                  {n}
                </span>
              ))}
            </div>
            <div className="mt-6 flex justify-between border-t border-[var(--line)] pt-4">
              <span className="gx-mono gx-label">MCP · API · Web</span>
              <span className="gx-mono gx-label">Hecho en Costa Rica</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
