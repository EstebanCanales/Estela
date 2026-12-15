"use client";

import { useEffect, useRef } from "react";
import { ALABASTER, BAYER4, DotBuffer, SLATE, folds, rand, runLoop } from "./dots";

type Mote = { x: number; y: number; vx: number; vy: number; life: number; slate: boolean };

/**
 * Esfera de memoria tramada (dithering ordenado) que gira despacio
 * y absorbe partículas: cada partícula es algo que le diste a tu IA.
 */
export default function MemoryOrb() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const buf = new DotBuffer(canvas);
    const r = rand(3);
    const motes: Mote[] = [];
    let spin = 0;

    const spawn = (W: number, H: number, m?: Mote) => {
      const o = m ?? ({} as Mote);
      // nacen a la derecha y abajo, como polvo que sube
      const side = r();
      o.x = side < 0.6 ? W * (0.75 + r() * 0.3) : W * (0.3 + r() * 0.7);
      o.y = side < 0.6 ? H * (0.2 + r() * 0.8) : H * (0.9 + r() * 0.15);
      o.vx = 0; o.vy = 0; o.life = 0; o.slate = r() < 0.12;
      return o;
    };

    const frame = (t: number, dt: number) => {
      const W = buf.w, H = buf.h;
      if (!W) return;
      spin += dt * 0.18;
      buf.clear();
      const cell = Math.max(3, Math.round(3.4 * buf.dpr));
      const cx = W * 0.48, cy = H * 0.5;
      const R = Math.min(W, H) * 0.27;
      const halo = R * 2.3;
      const cs = Math.cos(spin), sn = Math.sin(spin);

      const x0 = Math.max(0, Math.floor((cx - halo) / cell)), x1 = Math.min(W / cell, Math.ceil((cx + halo) / cell));
      const y0 = Math.max(0, Math.floor((cy - halo) / cell)), y1 = Math.min(H / cell, Math.ceil((cy + halo) / cell));
      for (let gy = y0; gy < y1; gy++) {
        for (let gx = x0; gx < x1; gx++) {
          const px = gx * cell + cell / 2, py = gy * cell + cell / 2;
          const dx = (px - cx) / R, dy = (py - cy) / R;
          const d2 = dx * dx + dy * dy;
          let k: number;
          if (d2 < 1) {
            const dz = Math.sqrt(1 - d2);
            const lambert = Math.max(0, -dx * 0.35 - dy * 0.55 + dz * 0.75);
            // textura que gira: zonas oscuras como continentes
            const ux = dx * cs + dz * sn, uz = -dx * sn + dz * cs;
            const tex = folds(ux * 0.9, dy * 0.9, uz * 0.9);
            k = 0.18 + lambert * 0.95 - Math.max(0, tex - 0.15) * 0.75;
            k += Math.pow(Math.max(0, 1 - d2), 3) * 0.25; // brillo central
          } else {
            const d = Math.sqrt(d2) - 1;
            k = Math.exp(-d * 3.2) * 0.32;
          }
          const th = BAYER4[(gy & 3) * 4 + (gx & 3)];
          if (k > th) buf.dot(gx * cell, gy * cell, cell - 1, Math.min(1, 0.35 + k * 0.75), ALABASTER);
        }
      }

      // polvo que cae hacia la esfera
      while (motes.length < 700) motes.push(spawn(W, H));
      for (const m of motes) {
        const dx = cx - m.x, dy = cy - m.y;
        const d = Math.hypot(dx, dy) || 1;
        const pull = 900 * buf.dpr / (d + 120 * buf.dpr);
        m.vx += ((dx / d) * pull - m.vx * 0.9 + -dy / d * 18 * buf.dpr) * dt;
        m.vy += ((dy / d) * pull - m.vy * 0.9 + dx / d * 18 * buf.dpr) * dt;
        m.x += m.vx * dt * 1.6;
        m.y += m.vy * dt * 1.6;
        m.life += dt;
        if (d < R * 0.92 || m.life > 14) spawn(W, H, m);
        const fade = Math.min(1, m.life * 1.2) * Math.min(1, (d - R * 0.92) / (R * 0.6));
        const s = Math.max(1, Math.round(cell * 0.55));
        buf.dot(Math.round(m.x / s) * s, Math.round(m.y / s) * s, s, fade * (m.slate ? 0.95 : 0.55), m.slate ? SLATE : ALABASTER);
      }
      buf.flush();
    };

    return runLoop(canvas, frame, () => {
      buf.resize();
      motes.length = 0;
      for (let i = 0; i < 700; i++) {
        const m = spawn(buf.w, buf.h);
        m.life = r() * 6;
        m.x = r() * buf.w; m.y = r() * buf.h;
        motes.push(m);
      }
    });
  }, []);

  return <canvas ref={ref} className="block h-full w-full" aria-hidden="true" />;
}
