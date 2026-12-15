"use client";

import { useEffect, useRef } from "react";
import { ALABASTER, DotBuffer, SLATE, rand, runLoop } from "./dots";

const CLIENTS = [
  { name: "CLAUDE", x: -3.4, z: 4.2 },
  { name: "CHATGPT", x: -1.3, z: 3.0 },
  { name: "CURSOR", x: 1.6, z: 3.3 },
  { name: "TU AGENTE", x: 3.6, z: 4.6 },
];
const GENIO = { x: 0.2, z: 9.5 };

/** Dunas de partículas finas con corrientes que van de cada IA hasta Genio. */
export default function ConnectField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const buf = new DotBuffer(canvas);
    const monoFamily = getComputedStyle(canvas).getPropertyValue("--font-geist-mono").trim() || "ui-monospace";
    const r = rand(21);
    const small = window.innerWidth < 760;

    const height = (x: number, z: number, t: number) =>
      0.55 * Math.sin(x * 0.55 + z * 0.35 + t * 0.15) +
      0.35 * Math.sin(z * 0.8 - x * 0.25 - t * 0.12) +
      0.18 * Math.sin(x * 1.7 + z * 1.3);

    // Suelo: más puntos sobre las crestas, como arena que el viento junta
    const G = small ? 22000 : 60000;
    const gu = new Float32Array(G), gv = new Float32Array(G), gj = new Float32Array(G);
    for (let i = 0; i < G; i++) {
      const u = r() * 2 - 1, v = Math.pow(r(), 0.75);
      const z = 1.4 + v * 13, x = u * (2 + z * 0.9);
      const crest = Math.max(0, height(x, z, 0) + 0.2);
      if (r() > 0.25 + 0.75 * Math.min(1, crest)) { i--; continue; }
      gu[i] = u; gv[i] = v; gj[i] = r();
    }

    const FLOW = small ? 900 : 2400;
    const flow = Array.from({ length: FLOW }, () => ({
      c: (r() * CLIENTS.length) | 0, t: r(), sp: 0.07 + r() * 0.08, off: (r() * 2 - 1) * Math.pow(r(), 2),
    }));

    const frame = (t: number, dt: number) => {
      const W = buf.w, H = buf.h;
      if (!W) return;
      buf.fastClear();
      const F = W * 0.42;
      const horizon = H * 0.18;
      const camY = 2.6;
      const cx = W * 0.5;
      const proj = (x: number, y: number, z: number) => ({ X: cx + (x / z) * F, Y: horizon + ((camY - y) / z) * F * 0.62, s: 1 / z });

      for (let i = 0; i < G; i++) {
        const z = 1.4 + gv[i] * 13;
        const x = gu[i] * (2 + z * 0.9);
        const y = height(x, z, t);
        const p = proj(x, y, z);
        if (p.Y < 0 || p.Y > H) continue;
        const ridge = Math.max(0, y) * 0.6;
        const k = (0.16 + ridge + gj[i] * 0.2) * Math.min(1, p.s * 3.4);
        buf.add(p.X, p.Y, k, ALABASTER);
      }

      const gp = proj(GENIO.x, height(GENIO.x, GENIO.z, t) + 0.9, GENIO.z);
      const nodes = CLIENTS.map((c) => proj(c.x, height(c.x, c.z, t) + 0.35, c.z));

      // corrientes finas
      for (const f of flow) {
        f.t += f.sp * dt;
        if (f.t > 1) { f.t -= 1; f.c = (r() * CLIENTS.length) | 0; }
        const a = nodes[f.c];
        const u = f.t, arc = Math.sin(u * Math.PI);
        const lift = arc * H * 0.16;
        const X = a.X + (gp.X - a.X) * u + f.off * 9 * buf.dpr * arc;
        const Y = a.Y + (gp.Y - a.Y) * u - lift + f.off * 4 * buf.dpr * arc;
        const k = arc * 0.75;
        buf.add(X, Y, k, u > 0.72 ? SLATE : ALABASTER);
      }

      // nodos: nubes densas de partículas
      const cloud = (X: number, Y: number, rad: number, n: number, k: number, seed: number) => {
        const q = rand(seed);
        for (let i = 0; i < n; i++) {
          const a = q() * Math.PI * 2 + t * (0.2 + q() * 0.4);
          const rr = rad * Math.pow(q(), 1.6);
          buf.add(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.9, k * (1 - (rr / rad) * 0.7), ALABASTER);
        }
      };
      nodes.forEach((n, i) => cloud(n.X, n.Y, 9 * buf.dpr, 420, 0.5, 100 + i));
      cloud(gp.X, gp.Y, 28 * buf.dpr, 2600, 0.45, 99);
      cloud(gp.X, gp.Y, 6 * buf.dpr, 300, 0.9, 98);
      buf.flush();

      const ctx = buf.ctx;
      ctx.font = `${10.5 * buf.dpr}px ${monoFamily}, ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(229,228,226,0.6)";
      nodes.forEach((n, i) => ctx.fillText(CLIENTS[i].name, n.X, n.Y + 24 * buf.dpr));
      ctx.fillStyle = "rgba(229,228,226,0.95)";
      ctx.fillText("GENIO", gp.X, gp.Y - 40 * buf.dpr);
    };

    return runLoop(canvas, frame, () => buf.resize());
  }, []);

  return <canvas ref={ref} className="block h-full w-full" aria-hidden="true" />;
}
