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

/** Colinas de polvo con flujos de partículas desde cada IA hasta Genio. */
export default function ConnectField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const buf = new DotBuffer(canvas);
    const monoFamily = getComputedStyle(canvas).getPropertyValue("--font-geist-mono").trim() || "ui-monospace";
    const r = rand(21);
    const ground = Array.from({ length: 11000 }, () => ({ u: r() * 2 - 1, v: Math.pow(r(), 0.8), j: r() }));
    const flow = Array.from({ length: 260 }, () => ({ c: (r() * CLIENTS.length) | 0, t: r(), sp: 0.08 + r() * 0.1, off: r() * 2 - 1 }));

    const height = (x: number, z: number, t: number) =>
      0.55 * Math.sin(x * 0.55 + z * 0.35 + t * 0.15) +
      0.35 * Math.sin(z * 0.8 - x * 0.25 - t * 0.12) +
      0.18 * Math.sin(x * 1.7 + z * 1.3);

    const frame = (t: number, dt: number) => {
      const W = buf.w, H = buf.h;
      if (!W) return;
      buf.clear();
      const F = W * 0.42;
      const horizon = H * 0.18;
      const camY = 2.6;
      const cx = W * 0.5;
      const cell = Math.max(2, Math.round(2.2 * buf.dpr));
      const proj = (x: number, y: number, z: number) => ({ X: cx + (x / z) * F, Y: horizon + ((camY - y) / z) * F * 0.62, s: 1 / z });

      for (const g of ground) {
        const z = 1.4 + g.v * 13;
        const x = g.u * (2 + z * 0.9);
        const y = height(x, z, t);
        const p = proj(x, y, z);
        if (p.Y < 0 || p.Y > H) continue;
        const ridge = Math.max(0, y) * 0.5;
        const k = (0.18 + ridge + g.j * 0.25) * Math.min(1, p.s * 3.2);
        const s = p.s > 0.3 ? cell : Math.max(1, cell - 1);
        buf.dot(Math.round(p.X / s) * s, Math.round(p.Y / s) * s, s, k, ALABASTER);
      }

      const gp = proj(GENIO.x, height(GENIO.x, GENIO.z, t) + 0.9, GENIO.z);
      const nodes = CLIENTS.map((c) => proj(c.x, height(c.x, c.z, t) + 0.35, c.z));

      // flujos: arcos de cada cliente hasta Genio
      for (const f of flow) {
        f.t += f.sp * dt;
        if (f.t > 1) { f.t -= 1; f.c = (r() * CLIENTS.length) | 0; }
        const a = nodes[f.c];
        const u = f.t;
        const lift = Math.sin(u * Math.PI) * H * 0.16;
        const X = a.X + (gp.X - a.X) * u + f.off * 6 * buf.dpr * Math.sin(u * Math.PI);
        const Y = a.Y + (gp.Y - a.Y) * u - lift;
        const k = Math.sin(u * Math.PI) * 0.9;
        buf.dot(Math.round(X / cell) * cell, Math.round(Y / cell) * cell, cell, k, u > 0.75 ? SLATE : ALABASTER);
      }

      // nodos
      const glow = (X: number, Y: number, rad: number, k: number) => {
        for (let i = 0; i < 90; i++) {
          const a = (i / 90) * Math.PI * 2 + t * 0.4;
          const rr = rad * (0.3 + 0.7 * ((i * 37) % 11) / 11);
          buf.dot(Math.round((X + Math.cos(a) * rr) / cell) * cell, Math.round((Y + Math.sin(a) * rr) / cell) * cell, cell, k * (1 - rr / rad / 1.3), ALABASTER);
        }
      };
      nodes.forEach((n) => glow(n.X, n.Y, 10 * buf.dpr, 0.9));
      glow(gp.X, gp.Y, 26 * buf.dpr, 1);
      buf.dot(gp.X - 3 * buf.dpr, gp.Y - 3 * buf.dpr, 6 * buf.dpr, 1, SLATE);
      buf.flush();

      const ctx = buf.ctx;
      ctx.font = `${11 * buf.dpr}px ${monoFamily}, ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(229,228,226,0.75)";
      nodes.forEach((n, i) => ctx.fillText(CLIENTS[i].name, n.X, n.Y + 24 * buf.dpr));
      ctx.fillStyle = "rgba(229,228,226,1)";
      ctx.fillText("GENIO", gp.X, gp.Y - 34 * buf.dpr);
    };

    return runLoop(canvas, frame, () => buf.resize());
  }, []);

  return <canvas ref={ref} className="block h-full w-full" aria-hidden="true" />;
}
