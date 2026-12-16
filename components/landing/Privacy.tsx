"use client";

import DotScene, { box, iso, type Paint } from "./DotScene";
import { PLAT, ACCENT, BLUE } from "./Flow";

const VERBS = [
  { n: "01", t: "Ver", d: "Todo lo que Estela sabe de ti, en un lugar." },
  { n: "02", t: "Corregir", d: "Si algo cambió, lo cambias tú." },
  { n: "03", t: "Borrar", d: "Un clic y se olvida. De verdad." },
];

const SLAB = { top: "rgb(150,150,150)", left: "rgb(60,60,60)", right: "rgb(95,95,95)", edge: "rgb(225,225,225)" };

function hash(i: number) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function centers(W: number, H: number, tall: boolean): [number, number][] {
  const y = H * (tall ? 0.7 : 0.68);
  return [[W / 6, y], [W / 2, y], [(W * 5) / 6, y]];
}

const paint: Paint = (g, W, H, t, tall) => {
  const C = centers(W, H, tall);
  const s = tall ? W * 0.062 : W * 0.05;

  C.forEach(([cx, cy], i) => {
    const P = iso(cx, cy, s);
    box(g, P, -1.2, -1.2, -0.4, 2.4, 2.4, 0.4, PLAT);
    const N = 5, h = 0.2, gap = 0.12;

    if (i === 0) {
      // Ver: la pila completa y un anillo que la recorre
      for (let k = 0; k < N; k++) box(g, P, -0.8, -0.8, k * (h + gap), 1.6, 1.6, h, SLAB);
      const z = (Math.sin(t * 1.2) * 0.5 + 0.5) * (N * (h + gap));
      const pts = [P(-1.05, -1.05, z), P(1.05, -1.05, z), P(1.05, 1.05, z), P(-1.05, 1.05, z)];
      g.strokeStyle = BLUE; g.lineWidth = s * 0.09; g.lineJoin = "round";
      g.beginPath(); g.moveTo(...pts[0]); pts.slice(1).forEach((p) => g.lineTo(...p)); g.closePath(); g.stroke();
    }

    if (i === 1) {
      // Corregir: una capa sale, cambia y vuelve
      const cyc = (t * 0.35) % 1;
      const out = Math.sin(Math.min(1, cyc / 0.8) * Math.PI); // 0 → 1 → 0
      for (let k = 0; k < N; k++) {
        const moving = k === 2;
        const dx = moving ? out * 1.25 : 0;
        box(g, P, -0.8 + dx, -0.8, k * (h + gap), 1.6, 1.6, h, moving && out > 0.15 ? { ...ACCENT, edge: "rgb(160,195,255)" } : SLAB);
      }
    }

    if (i === 2) {
      // Borrar: la capa de arriba se deshace en puntos
      const cyc = (t * 0.3) % 1;
      for (let k = 0; k < N - 1; k++) box(g, P, -0.8, -0.8, k * (h + gap), 1.6, 1.6, h, SLAB);
      const zTop = (N - 1) * (h + gap);
      if (cyc < 0.35) {
        box(g, P, -0.8, -0.8, zTop, 1.6, 1.6, h, SLAB);
      } else if (cyc < 0.85) {
        const p = (cyc - 0.35) / 0.5;
        for (let q = 0; q < 70; q++) {
          const x = -0.8 + hash(q) * 1.6, y = -0.8 + hash(q + 50) * 1.6;
          const z = zTop + h * hash(q + 90) + p * (0.6 + hash(q + 7) * 1.6);
          const a = Math.max(0, 1 - p * (0.8 + hash(q + 3) * 0.6));
          if (a <= 0) continue;
          const [px, py] = P(x + p * (hash(q + 11) - 0.5), y + p * (hash(q + 13) - 0.5), z);
          g.fillStyle = `rgba(230,230,230,${a})`;
          const r = s * 0.07;
          g.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }
    }
  });
};

export default function Privacy() {
  return (
    <section id="privacidad" className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal">
        Tu memoria
        <br />
        <span className="gx-accent">es tuya.</span>
      </h2>
      <div className="gx-reveal mt-14 md:mt-20">
        <DotScene paint={paint} aspect={2.8} aspectTall={1.5} cell={6} cellTall={4} className="gx-iso" />
        <ol className="gx-isolabels gx-isolabels--3">
          {VERBS.map((v) => (
            <li key={v.n}>
              <span className="gx-flow__n">{v.n}</span>
              <h3 className="gx-flow__t">{v.t}</h3>
              <p className="gx-flow__d">{v.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
