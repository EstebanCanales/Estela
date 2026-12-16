"use client";

import DotScene, { box, iso, path, tile, COS, type Paint } from "./DotScene";

const FLOW = [
  { n: "01", t: "Hablas", d: "Con Claude, sobre tu proyecto." },
  { n: "02", t: "Estela escucha", d: "Guarda la sesión completa." },
  { n: "03", t: "Se queda con lo importante", d: "Tu stack, tus gustos, lo que decidiste." },
  { n: "04", t: "Otra IA pregunta", d: "Cursor ya sabe todo eso." },
];

export const BLUE = "rgb(80,135,255)";
export const PLAT = { top: "rgb(46,46,46)", left: "rgb(22,22,22)", right: "rgb(32,32,32)", edge: "rgb(150,150,150)" };
export const SOLID = { top: "rgb(200,200,200)", left: "rgb(175,175,175)", right: "rgb(110,110,110)", edge: "rgb(235,235,235)" };
export const ACCENT = { top: "rgb(120,165,255)", left: "rgb(40,70,160)", right: "rgb(60,100,210)" };
export const DIM = { top: "rgb(120,120,120)", left: "rgb(50,50,50)", right: "rgb(75,75,75)" };

/** Cilindro isométrico (disco con espesor). */
export function disc(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, ry: number, h: number, top: string, side: string, edge?: string) {
  g.fillStyle = side;
  g.beginPath();
  g.ellipse(cx, cy, r, ry, 0, 0, Math.PI);
  g.lineTo(cx - r, cy - h);
  g.ellipse(cx, cy - h, r, ry, 0, Math.PI, 0, true);
  g.closePath(); g.fill();
  g.fillStyle = top;
  g.beginPath(); g.ellipse(cx, cy - h, r, ry, 0, 0, Math.PI * 2); g.fill();
  if (edge) { g.strokeStyle = edge; g.lineWidth = 1.6; g.stroke(); }
}

function centers(W: number, H: number, tall: boolean): [number, number][] {
  return tall
    ? [[W * 0.27, H * 0.3], [W * 0.73, H * 0.3], [W * 0.27, H * 0.8], [W * 0.73, H * 0.8]]
    : [0, 1, 2, 3].map((i) => [W * (0.125 + 0.25 * i), H * 0.7] as [number, number]);
}

const paint: Paint = (g, W, H, t, tall) => {
  const C = centers(W, H, tall);
  const s = tall ? W * 0.1 : W * 0.05;

  for (let i = 0; i < 3; i++) {
    const a = C[i], b = C[i + 1];
    path(g, [a[0], a[1] - s * 0.05], [b[0], b[1] - s * 0.05], t * 0.45 + i * 0.33, "rgb(170,170,170)", BLUE, Math.max(2.4, s * 0.07));
  }

  C.forEach(([cx, cy], i) => {
    const P = iso(cx, cy, s);
    box(g, P, -1.15, -1.15, -0.4, 2.3, 2.3, 0.4, PLAT);
    tile(g, P, -0.85, -0.85, 0.001, 1.7, 1.7, undefined, "rgb(70,70,70)", 1.2);
    const bob = Math.sin(t * 1.6 + i) * 0.08;

    if (i === 0 || i === 3) {
      // pantalla con líneas de chat
      box(g, P, -0.75, 0.15, 0, 1.5, 0.12, 1.35, SOLID);
      const lines: [number, number, string][] = i === 0
        ? [[1.0, 0.9, "rgb(20,20,20)"], [0.68, 0.6, BLUE], [0.36, 0.75, "rgb(20,20,20)"]]
        : [[1.0, 0.7, "rgb(20,20,20)"], [0.68, 0.95, "rgb(20,20,20)"], [0.36, 0.55, BLUE]];
      for (const [z, len, col] of lines) {
        const a = P(-0.6, 0.27, z), b = P(-0.6 + 1.2 * len, 0.27, z);
        g.strokeStyle = col; g.lineWidth = s * 0.12; g.lineCap = "round";
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      }
      box(g, P, -0.45, -0.6, 1.65 + bob, 0.9, 0.55, 0.16, i === 0 ? { top: "rgb(235,235,235)", left: "rgb(120,120,120)", right: "rgb(170,170,170)" } : ACCENT);
      if (i === 3) {
        const k = (t * 0.45 + 0.99) % 1;
        box(g, P, -0.2, -0.75, 2.7 - k * 0.9, 0.4, 0.4, 0.4, ACCENT);
      }
    }

    if (i === 1) {
      const r = 0.72 * Math.SQRT2 * COS * s, ry = 0.72 * Math.SQRT2 * 0.5 * s;
      for (let k = 0; k < 3; k++) {
        const [x, y] = P(0, 0, 0.1 + k * 0.48);
        disc(g, x, y, r, ry, 0.34 * s, k === 2 ? "rgb(220,220,220)" : "rgb(150,150,150)", "rgb(80,80,80)", "rgb(235,235,235)");
      }
      for (let k = 0; k < 2; k++) {
        const p = (t * 0.5 + k * 0.5) % 1;
        const [x, y] = P(0, 0, 1.55 + p * 0.5);
        g.strokeStyle = `rgba(80,135,255,${1 - p})`; g.lineWidth = s * 0.08;
        g.beginPath(); g.ellipse(x, y, r * (0.7 + p * 0.9), ry * (0.7 + p * 0.9), 0, 0, Math.PI * 2); g.stroke();
      }
    }

    if (i === 2) {
      const on = Math.floor(t * 0.8) % 9;
      for (let gx = 0; gx < 3; gx++) for (let gy = 0; gy < 3; gy++) {
        const k = gx * 3 + gy;
        const imp = k === 1 || k === 5 || k === 6 || k === on;
        const rise = k === on ? 0.35 + 0.3 * Math.sin(((t * 0.8) % 1) * Math.PI) : imp ? 0.35 : 0;
        box(g, P, -0.8 + gx * 0.58, -0.8 + gy * 0.58, 0, 0.42, 0.42, 0.25 + rise, imp ? ACCENT : DIM);
      }
    }
  });
};

export default function Flow() {
  return (
    <section id="flujo" className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal max-w-[14ch]">
        Así funciona.
        <br />
        <span className="gx-accent">Sin que hagas nada.</span>
      </h2>

      <div className="gx-reveal mt-14 md:mt-20">
        <DotScene paint={paint} aspect={3.3} aspectTall={0.95} cell={6} cellTall={5} className="gx-iso" />
        <ol className="gx-isolabels gx-isolabels--4">
          {FLOW.map((f) => (
            <li key={f.n}>
              <span className="gx-flow__n">{f.n}</span>
              <h3 className="gx-flow__t">{f.t}</h3>
              <p className="gx-flow__d">{f.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
