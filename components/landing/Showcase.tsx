"use client";

import { useEffect, useState } from "react";

const SHOTS = [
  { id: "memoria", t: "Memoria", d: "Todo lo que tus IAs saben de ti, con su origen y su fecha." },
  { id: "grafo", t: "Grafo", d: "De qué IA y de qué sesión vino cada recuerdo, y cuáles comparten tema." },
  { id: "sesiones", t: "Sesiones", d: "Pegas una conversación y Estela marca lo que se quedó." },
  { id: "actividad", t: "Actividad", d: "Qué IA preguntó qué, y cuándo. Cada una con su llave." },
];

/** Ventana de vidrio con capturas reales de la app, que pasan solas o con las pestañas. */
export default function Showcase() {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (hold) return;
    const t = setTimeout(() => setI((n) => (n + 1) % SHOTS.length), 5200);
    return () => clearTimeout(t);
  }, [i, hold]);

  return (
    <div className="gx-show gx-reveal" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="gx-show__bar">
        <span className="gx-show__dots" aria-hidden="true"><i /><i /><i /></span>
        <div className="gx-show__tabs" role="tablist" aria-label="Partes de la app">
          {SHOTS.map((s, k) => (
            <button key={s.id} role="tab" aria-selected={k === i} className={k === i ? "is-on" : ""} onClick={() => setI(k)}>
              {s.t}
            </button>
          ))}
        </div>
      </div>
      <div className="gx-show__screen">
        {SHOTS.map((s, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s.id} src={`producto/${s.id}.webp`} alt={`Estela, pantalla de ${s.t}`} width={1920} height={1200} loading="lazy" className={k === i ? "is-on" : ""} />
        ))}
      </div>
      <p className="gx-show__cap">{SHOTS[i].d}</p>
    </div>
  );
}
