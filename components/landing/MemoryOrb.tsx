"use client";

import { useEffect, useRef } from "react";
import { ALABASTER, DotBuffer, SLATE, folds, rand, runLoop } from "./dots";

type Mote = { x: number; y: number; vx: number; vy: number; life: number; slate: boolean };

/**
 * Esfera de memoria hecha de partículas finas que gira despacio
 * y absorbe polvo: cada mota es algo que le diste a tu IA.
 */
export default function MemoryOrb() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const buf = new DotBuffer(canvas);
    const r = rand(3);
    const small = window.innerWidth < 760;

    // Superficie: puntos repartidos en la esfera, más densos donde no hay "continentes"
    const N = small ? 16000 : 38000;
    const sx = new Float32Array(N), sy = new Float32Array(N), sz = new Float32Array(N), st = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - u * u);
      const x = q * Math.cos(a), y = u, z = q * Math.sin(a);
      const tex = folds(x * 0.9, y * 0.9, z * 0.9);
      if (tex > 0.12 && r() < 0.8) { i--; continue; }
      const shell = r() < 0.08 ? 1 + r() * 0.5 * r() : 1; // un poco de bruma fuera del borde
      sx[i] = x * shell; sy[i] = y * shell; sz[i] = z * shell;
      st[i] = shell > 1 ? 0.25 : tex > 0.12 ? 0.35 : 1;
    }

    const motes: Mote[] = [];
    const M = small ? 500 : 1100;
    let spin = 0;

    const spawn = (W: number, H: number, m?: Mote) => {
      const o = m ?? ({} as Mote);
      const side = r();
      o.x = side < 0.6 ? W * (0.75 + r() * 0.3) : W * (0.3 + r() * 0.7);
      o.y = side < 0.6 ? H * (0.2 + r() * 0.8) : H * (0.9 + r() * 0.15);
      o.vx = 0; o.vy = 0; o.life = 0; o.slate = r() < 0.1;
      return o;
    };

    const frame = (_t: number, dt: number) => {
      const W = buf.w, H = buf.h;
      if (!W) return;
      spin += dt * 0.16;
      buf.fastClear();
      const cx = W * 0.48, cy = H * 0.5;
      const R = Math.min(W, H) * 0.29;
      const cs = Math.cos(spin), sn = Math.sin(spin);
      const tilt = 0.32, ct = Math.cos(tilt), stt = Math.sin(tilt);

      for (let i = 0; i < N; i++) {
        const x = sx[i] * cs + sz[i] * sn;
        const z0 = -sx[i] * sn + sz[i] * cs;
        const y = sy[i] * ct - z0 * stt;
        const z = sy[i] * stt + z0 * ct;
        // la cara de atrás apenas se ve
        const front = z > 0 ? 1 : 0.12;
        const lambert = Math.max(0, -x * 0.45 + y * 0.55 + z * 0.7);
        const rim = Math.pow(1 - Math.abs(z), 4) * 0.35;
        const k = st[i] * front * (0.12 + lambert * 0.9 + rim);
        buf.add(cx + x * R, cy - y * R, k, ALABASTER);
      }

      while (motes.length < M) motes.push(spawn(W, H));
      for (const m of motes) {
        const dx = cx - m.x, dy = cy - m.y;
        const d = Math.hypot(dx, dy) || 1;
        const pull = (900 * buf.dpr) / (d + 120 * buf.dpr);
        m.vx += ((dx / d) * pull - m.vx * 0.9 + (-dy / d) * 18 * buf.dpr) * dt;
        m.vy += ((dy / d) * pull - m.vy * 0.9 + (dx / d) * 18 * buf.dpr) * dt;
        m.x += m.vx * dt * 1.6;
        m.y += m.vy * dt * 1.6;
        m.life += dt;
        if (d < R * 0.95 || m.life > 14) spawn(W, H, m);
        const fade = Math.min(1, m.life * 1.2) * Math.max(0, Math.min(1, (d - R * 0.95) / (R * 0.6)));
        const c = m.slate ? SLATE : ALABASTER;
        const k = fade * (m.slate ? 1 : 0.7);
        buf.add(m.x, m.y, k, c);
        buf.add(m.x - m.vx * 0.012, m.y - m.vy * 0.012, k * 0.35, c);
      }
      buf.flush();
    };

    return runLoop(canvas, frame, () => {
      buf.resize();
      motes.length = 0;
      for (let i = 0; i < M; i++) {
        const m = spawn(buf.w, buf.h);
        m.life = r() * 6;
        m.x = r() * buf.w; m.y = r() * buf.h;
        motes.push(m);
      }
    });
  }, []);

  return <canvas ref={ref} className="block h-full w-full" aria-hidden="true" />;
}
