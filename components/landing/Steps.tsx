"use client";

import { useEffect, useRef, useState } from "react";
import AsciiVideo from "./AsciiVideo";
import { FUEGO, OLAS, GAVIOTA, RAICES_FOTO, ESTRELLAS_FOTO, AURORA_FOTO } from "./Hero";

type Step = { n: string; t: string; d: string; src?: readonly string[]; img?: string; f: [number, number]; z: number; lv: [number, number] };

const GROW = 3.4;

const STEPS: Step[] = [
  { n: "01", t: "Captura", d: "Cada sesión se guarda sola.", src: FUEGO, f: [0.5, 0.52], z: 1.15, lv: [0.1, 0.8] },
  { n: "02", t: "Extrae", d: "Saca hechos, gustos y decisiones.", src: OLAS, f: [0.5, 0.6], z: 1.3, lv: [0.12, 0.7] },
  { n: "03", t: "Ordena", d: "Cada recuerdo con fecha y origen.", img: RAICES_FOTO, f: [0.64, 0.42], z: 1.15, lv: [0.08, 0.6] },
  { n: "04", t: "Conecta", d: "Une lo que se parece.", img: ESTRELLAS_FOTO, f: [0.62, 0.45], z: 1.1, lv: [0.2, 0.6] },
  { n: "05", t: "Recuerda", d: "Le da a tu IA lo justo.", img: AURORA_FOTO, f: [0.36, 0.45], z: 1.05, lv: [0.25, 0.85] },
  { n: "06", t: "Olvida", d: "Lo que borras, se va.", img: GAVIOTA, f: [0.64, 0.62], z: 2.2, lv: [0.1, 0.7] },
];

export default function Steps() {
  const [open, setOpen] = useState(0);
  const accRef = useRef<HTMLDivElement>(null);

  // Ancho fijo de la carta abierta: el lienzo no cambia de tamaño mientras la carta crece,
  // así no se borra ni parpadea.
  useEffect(() => {
    const el = accRef.current;
    if (!el) return;
    const set = () => {
      const w = el.clientWidth;
      const n = STEPS.length;
      const gap = 10;
      const open = ((w - gap * (n - 1)) * GROW) / (GROW + n - 1);
      el.style.setProperty("--accw", `${Math.round(open)}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <section id="como-funciona" className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal max-w-[14ch]">
        Guarda. Ordena.
        <br />
        <span className="gx-accent">Recuerda.</span>
      </h2>

      <div ref={accRef} className="gx-acc gx-reveal mt-16 md:mt-24">
        {STEPS.map((s, i) => (
          <article
            key={s.n}
            className={`gx-card gx-acc__card${i === open ? " is-open" : ""}`}
            tabIndex={0}
            onMouseEnter={() => setOpen(i)}
            onFocus={() => setOpen(i)}
            onClick={() => setOpen(i)}
          >
            <AsciiVideo
              sources={s.src ? [...s.src] : undefined}
              image={s.img}
              cell={4}
              cellMobile={4}
              box={[0.5, 0.5, s.z]}
              focus={s.f}
              levels={s.lv}
              interactive={false}
              className="gx-ascii gx-ascii--card"
            />
            <span className="gx-card__n">{s.n}</span>
            <div className="gx-acc__body">
              <h3 className="gx-step__t">{s.t}</h3>
              <div className="gx-acc__more">
                <p className="gx-step__d">{s.d}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
