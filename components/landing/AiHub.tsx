"use client";

import { useState } from "react";
import DotScene, { type Paint } from "./DotScene";
import { LOGOS } from "./logos";

/**
 * Todas las IAs conectadas a Estela, con sus logos dibujados en puntos.
 * Un pulso viaja de cada IA al centro.
 */

const NAMES = ["Claude", "Gemini", "Cursor", "Copilot", "Perplexity", "Tu agente"];
type P = [number, number];
const WIDE: P[] = [[0.12, 0.2], [0.08, 0.52], [0.12, 0.84], [0.88, 0.2], [0.92, 0.52], [0.88, 0.84]];
const TALL: P[] = [[0.18, 0.11], [0.5, 0.07], [0.82, 0.11], [0.18, 0.86], [0.5, 0.9], [0.82, 0.86]];

const PATHS: Record<string, Path2D> = {};
function logoPath(name: string) {
  if (!PATHS[name] && LOGOS[name]) PATHS[name] = new Path2D(LOGOS[name]);
  return PATHS[name];
}

const paint: Paint = (g, W, H, t, tall) => {
  const nodes = (tall ? TALL : WIDE).map(([x, y]) => [x * W, y * H] as P);
  const cx = W / 2, cy = H / 2;
  const R = Math.min(W, H) * (tall ? 0.15 : 0.14);
  const L = Math.min(W, H) * (tall ? 0.15 : 0.15); // tamaño de cada logo

  // anillos del centro
  g.lineWidth = 2.2;
  [[1.0, "rgb(200,200,200)"], [1.4, "rgb(90,90,90)"], [1.85, "rgb(55,55,55)"]].forEach(([k, c]) => {
    g.strokeStyle = c as string;
    g.beginPath(); g.arc(cx, cy, R * (k as number), 0, Math.PI * 2); g.stroke();
  });

  // líneas y pulsos
  nodes.forEach(([x, y], i) => {
    const dx = cx - x, dy = cy - y, d = Math.hypot(dx, dy);
    const ux = dx / d, uy = dy / d;
    const a: P = [x + ux * L * 0.75, y + uy * L * 0.75], b: P = [cx - ux * R * 1.05, cy - uy * R * 1.05];
    g.strokeStyle = "rgb(150,150,150)"; g.lineWidth = 2.6; g.setLineDash([3, 6]);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.setLineDash([]);
    const p = (t * 0.32 + i * 0.173) % 1;
    const px = a[0] + (b[0] - a[0]) * p, py = a[1] + (b[1] - a[1]) * p;
    const pr = Math.max(9, L * 0.28);
    const gr = g.createRadialGradient(px, py, 0, px, py, pr);
    gr.addColorStop(0, "rgb(110,160,255)"); gr.addColorStop(0.45, "rgb(70,115,230)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(px, py, pr, 0, Math.PI * 2); g.fill();
  });

  // logos
  nodes.forEach(([x, y], i) => {
    const name = NAMES[i];
    const path = logoPath(name);
    g.save();
    g.translate(x, y);
    if (path) {
      const k = L / 24;
      g.scale(k, k); g.translate(-12, -12);
      g.fillStyle = "rgb(235,235,235)";
      g.fill(path, "evenodd");
    } else {
      // "Tu agente": una terminal
      g.strokeStyle = "rgb(235,235,235)"; g.lineWidth = L * 0.1; g.lineCap = "round"; g.lineJoin = "round";
      g.beginPath(); g.moveTo(-L * 0.42, -L * 0.28); g.lineTo(-L * 0.08, 0); g.lineTo(-L * 0.42, L * 0.28); g.stroke();
      g.beginPath(); g.moveTo(L * 0.02, L * 0.3); g.lineTo(L * 0.42, L * 0.3); g.stroke();
    }
    g.restore();
  });

  // Estela al centro: un punto con su estela
  const s = R / 13;
  const blob = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(cx + x * s, cy + y * s, r * s, 0, Math.PI * 2); g.fill(); };
  const breathe = 1 + Math.sin(t * 1.4) * 0.04;
  blob(3.4, -3.4, 5.4 * breathe, "rgb(240,240,240)");
  blob(-3.2, 2.4, 3.1, "rgb(120,165,255)");
  blob(-7.4, 6.2, 1.9, "rgb(150,150,150)");
  blob(-10, 9, 1.1, "rgb(110,110,110)");
};

export default function AiHub() {
  const [tall, setTall] = useState(false);
  const pos = tall ? TALL : WIDE;

  return (
    <div className="gx-reveal">
      <DotScene paint={paint} aspect={2.15} aspectTall={0.78} cell={5} cellTall={4} className="gx-hub2" onTall={setTall}>
        {NAMES.map((n, i) => (
          <span key={n} className="gx-hub2__name" style={{ left: `${pos[i][0] * 100}%`, top: `${pos[i][1] * 100}%` }}>
            {n}
          </span>
        ))}
      </DotScene>
    </div>
  );
}
