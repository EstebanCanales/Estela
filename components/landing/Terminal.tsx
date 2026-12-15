"use client";

import { useEffect, useRef, useState } from "react";

// Guion de la demo: una sesión entra, se extraen hechos y luego otra IA los recuerda
const SCRIPT: { text: string; kind?: "cmd" | "out" | "hi" | "gap"; delay?: number }[] = [
  { text: "# sesión desde Claude · 15 dic 2026", kind: "out" },
  { text: 'genio.capture("Abrí una cafetería en Tarrazú. Prefiero respuestas cortas.")', kind: "cmd" },
  { text: "  ✓ sesión #128 guardada · 2 mensajes", kind: "out" },
  { text: "  ├─ hecho      tiene una cafetería en Tarrazú", kind: "hi" },
  { text: "  ├─ preferencia respuestas cortas", kind: "hi" },
  { text: "  └─ actualiza  «trabaja en una agencia» → cerrado desde hoy", kind: "out" },
  { text: "", kind: "gap" },
  { text: "# días después, desde Cursor", kind: "out" },
  { text: 'genio.recall("¿para qué negocio es esta web?")', kind: "cmd" },
  { text: "  → cafetería en Tarrazú (sesión #128, hace 3 días)", kind: "hi" },
  { text: "  → responder corto", kind: "hi" },
];

export default function Terminal() {
  const box = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState(0);
  const [chars, setChars] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLine(SCRIPT.length);
      return;
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setStarted(true), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    if (line >= SCRIPT.length) {
      const again = setTimeout(() => { setLine(0); setChars(0); }, 6000);
      return () => clearTimeout(again);
    }
    const cur = SCRIPT[line];
    if (cur.kind === "cmd" && chars < cur.text.length) {
      const id = setTimeout(() => setChars((c) => c + 2), 24);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => { setLine((l) => l + 1); setChars(0); }, cur.kind === "cmd" ? 380 : cur.kind === "gap" ? 500 : 260);
    return () => clearTimeout(id);
  }, [started, line, chars]);

  return (
    <section className="border-t border-[var(--line)]" aria-labelledby="demo-title">
      <div className="gx-wrap grid gap-12 border-x border-[var(--line)] px-6 py-24 md:px-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="gx-reveal">
          <p className="gx-mono gx-label mb-8">Así recuerda</p>
          <h2 id="demo-title" className="gx-h2">
            Lo que le dijiste a una IA,
            <br />
            <span className="gx-quiet">lo sabe la siguiente.</span>
          </h2>
          <p className="mt-8 max-w-[40ch] text-[16px] leading-[1.6] text-[var(--mute)]">
            Hablas con Claude por la mañana y abres Cursor por la tarde. Las dos leen la misma memoria, así que la segunda ya
            sabe lo que le contaste a la primera.
          </p>
        </div>
        <div ref={box} className="gx-term gx-reveal overflow-hidden" aria-label="Demostración de Genio en una terminal">
          <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-3">
            <span className="gx-mono gx-label">genio · memoria</span>
            <span className="gx-mono text-[var(--dim)]">● ● ●</span>
          </div>
          <pre className="min-h-[360px] whitespace-pre-wrap px-5 py-5">
            {SCRIPT.slice(0, Math.min(line + 1, SCRIPT.length)).map((l, i) => {
              const typing = i === line && l.kind === "cmd";
              const t = typing ? l.text.slice(0, chars) : l.text;
              return (
                <div key={i}>
                  {l.kind === "cmd" ? (
                    <>
                      <i>›</i> <b>{t}</b>
                    </>
                  ) : l.kind === "hi" ? (
                    <b>{t}</b>
                  ) : (
                    t || " "
                  )}
                  {i === Math.min(line, SCRIPT.length - 1) && <span className="gx-caret ml-1" />}
                </div>
              );
            })}
          </pre>
        </div>
      </div>
    </section>
  );
}
