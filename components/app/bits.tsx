"use client";
import { LOGOS } from "@/components/landing/logos";
import { LogoMark } from "@/components/landing/Logo";
import { useEffect, useState } from "react";
import { api, KIND_LABEL, type Memory } from "./api";
import { Badge } from "@/components/ui/badge";

/** De qué IA viene algo, con su logo cuando lo tenemos. */
export function Source({ name, size = 28 }: { name: string; size?: number }) {
  const key = Object.keys(LOGOS).find((k) => name.toLowerCase().includes(k.toLowerCase()));
  const mine = /^(web|t[uú]|escrito a mano|corregido a mano|manual)$/i.test(name);
  return (
    <span className="ea-src" style={{ width: size, height: size }} title={name} aria-hidden="true">
      {key ? (
        <svg viewBox="0 0 24 24" width={size * 0.5} height={size * 0.5}>
          <path d={LOGOS[key]} fill="currentColor" />
        </svg>
      ) : mine ? (
        <LogoMark size={size * 0.52} />
      ) : (
        <b style={{ fontSize: size * 0.4 }}>{name.trim().charAt(0).toUpperCase()}</b>
      )}
    </span>
  );
}

/** "Web" es la persona desde la app; lo demás es el nombre de una llave. */
export const who = (via: string) => (via === "Web" ? "Tú" : via);

export type Stats = { memories: number; sessions: number; recalls: number; corrected: number; keys: number; connected: number; byKind: Record<string, number> };

/** Cifras de la cuenta. Se vuelven a pedir cuando algo cambia (evento "estela:cambio"). */
export function useStats() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    const load = () => api<Stats>("/api/v1/stats").then(setS).catch(() => {});
    load();
    window.addEventListener("estela:cambio", load);
    return () => window.removeEventListener("estela:cambio", load);
  }, []);
  return s;
}
export const changed = () => window.dispatchEvent(new Event("estela:cambio"));

/** Un número que sube hasta su valor la primera vez que aparece. */
export function Count({ to }: { to: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setN(to);
    let raf = 0;
    const t0 = performance.now(), from = n;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      setN(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to]);
  return <>{n}</>;
}

/** El tipo de un recuerdo, como etiqueta gris (el color queda para los estados). */
export function KindBadge({ kind }: { kind: Memory["kind"] }) {
  return <Badge dot>{KIND_LABEL[kind]}</Badge>;
}

export function PageHead({ title, desc, actions }: { title: React.ReactNode; desc?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="ea-ph">
      <div className="min-w-0">
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {actions && <div className="ea-ph__acts">{actions}</div>}
    </div>
  );
}

export function Panel({ title, desc, actions, children, className = "", flush, bodyClass = "" }: { title?: React.ReactNode; desc?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; flush?: boolean; bodyClass?: string }) {
  return (
    <section className={`ea-panel ${className}`}>
      {(title || actions) && (
        <div className="ea-panel__head">
          <div className="min-w-0">
            {title && <h2>{title}</h2>}
            {desc && <p>{desc}</p>}
          </div>
          {actions && <div className="ea-panel__acts">{actions}</div>}
        </div>
      )}
      <div className={`${flush ? "ea-panel__flush" : "ea-panel__body"} ${bodyClass}`.trim()}>{children}</div>
    </section>
  );
}
