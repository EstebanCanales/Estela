"use client";

import { useEffect, useRef } from "react";
import { ALABASTER, DotBuffer, SLATE, folds, rand, runLoop } from "./dots";

type P = {
  x: number; y: number; z: number;     // posición final
  nx: number; ny: number; nz: number;  // normal aproximada
  sx: number; sy: number; sz: number;  // de dónde llega volando
  tone: number;                        // brillo propio (surcos más oscuros)
  born: number;                        // 0..1, cuándo aparece
  flash: number;                       // destello al guardarse un recuerdo nuevo
};

const COUNT = 64000;
const GROW_SECONDS = 6;

function buildBrain(count: number): P[] {
  const r = rand(7);
  const pts: P[] = [];
  const base = { x: -0.12, y: -0.6, z: 0 }; // la memoria crece desde el tallo

  const push = (x: number, y: number, z: number, nx: number, ny: number, nz: number, tone: number, born: number) => {
    const a = r() * Math.PI * 2, d = 2.2 + r() * 2.5;
    pts.push({
      x, y, z, nx, ny, nz,
      sx: x + Math.cos(a) * d, sy: y + (r() - 0.3) * d, sz: z + Math.sin(a) * d,
      tone, born, flash: 0,
    });
  };

  for (let i = 0; i < count; i++) {
    const roll = r();
    if (roll < 0.06) {
      // Tallo: largo y fino, baja hasta el borde
      const t = r();
      const y = -0.3 - t * 2.1;
      const rad = 0.12 * (1 - t * 0.6) * Math.sqrt(r());
      const a = r() * Math.PI * 2;
      const x = -0.12 + Math.sin(t * 2.4) * 0.07 + Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      push(x, y, z, Math.cos(a), 0, Math.sin(a), 0.55 + r() * 0.3, t * 0.06 * r());
      continue;
    }
    if (roll < 0.14) {
      // Cerebelo, con estrías horizontales
      let dx = r() * 2 - 1, dy = r() * 2 - 1, dz = r() * 2 - 1;
      const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
      const x = -0.78 + dx * 0.36, y = -0.52 + dy * 0.24, z = dz * 0.58;
      const stripe = 0.5 + 0.5 * Math.sin(y * 64 + dz * 3);
      if (r() > 0.1 + 0.9 * stripe * stripe) { i--; continue; }
      const tone = 0.25 + 0.45 * stripe;
      const born = 0.05 + Math.hypot(x - base.x, y - base.y, z) * 0.22 + r() * 0.12;
      push(x, y, z, dx, dy, dz, tone, born);
      continue;
    }
    // Cerebro: elipsoide deformado con cisura central y circunvoluciones
    let dx = r() * 2 - 1, dy = r() * 2 - 1, dz = r() * 2 - 1;
    const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
    const inner = r() < 0.05;
    let rx = 1.18, ry = dy > 0 ? 0.86 : 0.5, rz = 0.92;
    let k = 1 + 0.08 * dx;
    // lóbulo temporal
    if (dy < 0) k += 0.12 * Math.exp(-((dx - 0.2) ** 2) / 0.18) * Math.abs(dz);
    // cisura longitudinal arriba
    if (dy > 0) ry -= 0.16 * Math.exp(-((dz / 0.13) ** 2)) * dy;
    const f = folds(dx * 2.3, dy * 2.3, dz * 2.3);
    const ridge0 = Math.max(0, Math.min(1, 0.5 + f * 1.5));
    // más puntos sobre las circunvoluciones, menos en los surcos: así se leen los pliegues
    if (!inner && r() > 0.12 + 0.88 * ridge0 * ridge0) { i--; continue; }
    k *= 1 + 0.06 * f;
    if (inner) k *= 0.55 + r() * 0.35;
    rx *= k; ry *= k; rz *= k;
    const x = dx * rx + 0.05, y = dy * ry - 0.02, z = dz * rz;
    const ridge = ridge0;
    const tone = inner ? 0.18 : 0.2 + 0.8 * ridge * ridge;
    const born = 0.08 + Math.hypot(x - base.x, y - base.y, z) * 0.32 + r() * 0.18;
    push(x, y, z, dx, dy, dz, tone, born);
  }
  return pts;
}

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));

export default function BrainField({ onCount }: { onCount?: (n: number) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const buf = new DotBuffer(canvas, [0, 0, 0]);
    const pts = buildBrain(window.innerWidth < 760 ? 26000 : COUNT);
    const maxBorn = pts.reduce((m, p) => Math.max(m, p.born), 0);
    for (const p of pts) p.born /= maxBorn;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let clock = reduce ? GROW_SECONDS : 0;
    let mx = 0, my = 0, tmx = 0, tmy = 0;
    let hover = { x: -9999, y: -9999 };
    let nextFlash = 0;
    let lastCount = -1;
    const pick = rand(11);

    const onMove = (e: PointerEvent) => {
      const rc = canvas.getBoundingClientRect();
      tmx = ((e.clientX - rc.left) / rc.width) * 2 - 1;
      tmy = ((e.clientY - rc.top) / rc.height) * 2 - 1;
      hover = { x: (e.clientX - rc.left) * buf.dpr, y: (e.clientY - rc.top) * buf.dpr };
    };
    const onLeave = () => { tmx = tmy = 0; hover = { x: -9999, y: -9999 }; };
    window.addEventListener("pointermove", onMove, { passive: true });
    canvas.addEventListener("pointerleave", onLeave);

    const frame = (t: number, dt: number) => {
      clock += dt;
      mx += (tmx - mx) * 0.04;
      my += (tmy - my) * 0.04;
      const grow = Math.min(1, 0.12 + (clock / GROW_SECONDS) * 0.88);

      // Un recuerdo nuevo cada tanto: destello en azul pizarra
      if (clock > nextFlash) {
        nextFlash = clock + 0.18 + pick() * 0.35;
        const p = pts[(pick() * pts.length) | 0];
        if (p.born < grow) p.flash = 1;
      }

      buf.fastClear();
      const W = buf.w, H = buf.h;
      const S = Math.min(W * 0.3, H * 0.33);
      const cx = W * 0.47, cy = H * 0.38;
      const ay = -0.55 + Math.sin(t * 0.12) * 0.35 + mx * 0.5;
      const ax = 0.16 + my * 0.18;
      const cya = Math.cos(ay), sya = Math.sin(ay), cxa = Math.cos(ax), sxa = Math.sin(ax);
      const R = 90 * buf.dpr;
      let shown = 0;

      for (const p of pts) {
        const life = (grow - p.born) / 0.08;
        if (life <= 0) continue;
        shown++;
        const e = ease(life);
        const x0 = p.sx + (p.x - p.sx) * e;
        const y0 = p.sy + (p.y - p.sy) * e;
        const z0 = p.sz + (p.z - p.sz) * e;
        // rotar
        const x1 = x0 * cya + z0 * sya;
        const z1 = -x0 * sya + z0 * cya;
        const y2 = y0 * cxa - z1 * sxa;
        const z2 = y0 * sxa + z1 * cxa;
        const persp = 3.4 / (3.4 + z2);
        let X = cx + x1 * S * persp;
        let Y = cy - y2 * S * persp;
        // luz desde arriba a la izquierda
        const nx = p.nx * cya + p.nz * sya;
        const nz = -p.nx * sya + p.nz * cya;
        const light = 0.45 + 0.55 * Math.max(0, nx * -0.35 + p.ny * 0.65 + nz * -0.55);
        const depth = 0.45 + 0.55 * Math.max(0, Math.min(1, (1.4 - z2) / 2.4));
        let k = p.tone * light * depth * (0.25 + 0.75 * e);
        // el cursor separa los puntos
        const dxh = X - hover.x, dyh = Y - hover.y;
        const d2 = dxh * dxh + dyh * dyh;
        if (d2 < R * R) {
          const f = 1 - Math.sqrt(d2) / R;
          const inv = 1 / (Math.sqrt(d2) + 1);
          X += dxh * inv * f * 14 * buf.dpr;
          Y += dyh * inv * f * 14 * buf.dpr;
          k = Math.min(1, k + f * 0.35);
        }
        if (p.flash > 0.02) {
          const rr = 2.2 * buf.dpr;
          for (let j = 0; j < 10; j++) {
            const a = (j / 10) * Math.PI * 2;
            buf.add(X + Math.cos(a) * rr * (1 + (1 - p.flash) * 2), Y + Math.sin(a) * rr * (1 + (1 - p.flash) * 2), p.flash * 0.9, SLATE);
          }
          p.flash *= Math.pow(0.05, dt);
        }
        buf.add(X, Y, Math.min(1, k * 1.05), ALABASTER);
      }
      buf.flush();

      if (onCount && Math.abs(shown - lastCount) > 20) {
        lastCount = shown;
        onCount(shown);
      }
    };

    const stop = runLoop(canvas, frame, () => buf.resize());
    return () => {
      stop();
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, [onCount]);

  return <canvas ref={ref} className="block h-full w-full" aria-hidden="true" />;
}
