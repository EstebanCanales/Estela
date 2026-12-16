"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { Source, who } from "./bits";

const NAMES = /^(Diego|Laura|Esteban|Estela|Next|Postgres|Prisma|Stripe|TypeScript|MongoDB|Claude|Cursor|Gemini)\b/;
function lowerStart(t: string) {
  return NAMES.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
}

type Ev = { id: string; at: string; type: "sesion" | "nuevo" | "corregido" | "editado" | "olvidado" | "consulta" | "llave" | "borrado"; via: string; text: string; ref?: string; n?: number };
const FILTERS = [
  { id: "todo", label: "Todo", types: null },
  { id: "consulta", label: "Consultas", types: ["consulta"] },
  { id: "aprende", label: "Lo que aprendió", types: ["sesion", "nuevo"] },
  { id: "cambio", label: "Cambios", types: ["corregido", "editado", "olvidado", "borrado"] },
] as const;

function line(e: Ev) {
  const w = who(e.via);
  switch (e.type) {
    case "consulta": return <><b>{w}</b> {e.via === "Web" ? "preguntaste" : "preguntó"} <q>{e.text}</q> <em>{e.n ? `${e.n} ${e.n === 1 ? "recuerdo" : "recuerdos"}` : "nada"}</em></>;
    case "sesion": return <><b>{w}</b> {e.via === "Web" ? "guardaste" : "guardó"} la sesión <q>{e.text}</q> <em>{e.n ? `${e.n} ${e.n === 1 ? "nuevo" : "nuevos"}` : "nada nuevo"}</em></>;
    case "nuevo": return <>Aprendió que {lowerStart(e.text)}</>;
    case "corregido": return <>Actualizó un recuerdo: {e.text}</>;
    case "editado": return <><b>{w}</b> {e.via === "Web" ? "corregiste" : "corrigió"}: {e.text}</>;
    case "olvidado": return <><b>{w}</b> {e.via === "Web" ? "olvidaste" : "olvidó"}: {e.text}</>;
    default: return <>{e.text}</>;
  }
}

function dayLabel(iso: string) {
  const d = new Date(iso), t = new Date();
  const days = Math.round((new Date(t.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 864e5);
  if (days === 0) return "Hoy";
  if (days === 1) return "Ayer";
  return d.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
}

export default function ActivityView() {
  const [data, setData] = useState<{ events: Ev[]; days: Record<string, number>; now: number } | null>(null);
  const [f, setF] = useState<(typeof FILTERS)[number]["id"]>("todo");
  const [via, setVia] = useState<string | null>(null);
  useEffect(() => void api<{ events: Ev[]; days: Record<string, number> }>("/api/v1/activity?limit=300").then((r) => setData({ ...r, now: Date.now() })), []);

  const vias = useMemo(() => [...new Set((data?.events || []).map((e) => e.via))], [data]);
  const types = FILTERS.find((x) => x.id === f)!.types as readonly string[] | null;
  const shown = (data?.events || []).filter((e) => (!types || types.includes(e.type)) && (!via || e.via === via));
  const groups: { label: string; items: Ev[] }[] = [];
  for (const e of shown) {
    const label = dayLabel(e.at);
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] });
    groups.at(-1)!.items.push(e);
  }

  // Los últimos 35 días, en puntos: más grande, más pasó ese día.
  const cells = Array.from({ length: 35 }, (_, i) => {
    const d = new Date((data?.now || 0) - (34 - i) * 864e5);
    const k = d.toISOString().slice(0, 10);
    return { k, n: data?.days[k] || 0, d };
  });
  const max = Math.max(1, ...cells.map((c) => c.n));
  const asks = (data?.events || []).filter((e) => e.type === "consulta");

  return (
    <>
      <div className="ea-kick">Actividad</div>
      <h1 className="ea-h1 mt-3">Quién te <em>recordó.</em></h1>
      <p className="ea-sub">Cada vez que una IA pregunta, guarda o corrige algo, queda aquí. Con su llave, para que sepas quién fue.</p>

      <div className="ea-act-top">
        <div className="ea-glass ea-heat" style={{ visibility: data ? undefined : "hidden" }}>
          <div className="ea-kick">Últimos 35 días</div>
          <div className="ea-heat__grid" role="img" aria-label="Actividad por día">
            {cells.map((c) => (
              <i key={c.k} title={`${c.d.toLocaleDateString("es", { day: "numeric", month: "short" })}: ${c.n}`} style={{ ["--k" as string]: c.n ? 0.35 + (0.65 * c.n) / max : 0 }} className={c.n ? "is-on" : ""} />
            ))}
          </div>
        </div>
        <div className="ea-glass ea-who">
          <div className="ea-kick">Quién pregunta más</div>
          {vias.filter((v) => v !== "Web").map((v) => {
            const n = asks.filter((e) => e.via === v).length;
            return (
              <button key={v} className="ea-who__row" aria-pressed={via === v} onClick={() => setVia(via === v ? null : v)}>
                <Source name={v} size={26} /><span>{v}</span>
                <span className="ea-score flex-1"><i style={{ width: `${(n / Math.max(1, asks.length)) * 100}%` }} /></span>
                <em>{n}</em>
              </button>
            );
          })}
          {vias.filter((v) => v !== "Web").length === 0 && <p className="mt-3 text-[14px] text-[var(--dim)]">Ninguna IA ha preguntado todavía. <Link href="/app/conectar" className="ea-link">Conecta una</Link>.</p>}
        </div>
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-2">
        {FILTERS.map((x) => <button key={x.id} className="ea-chip" aria-pressed={f === x.id} onClick={() => setF(x.id)}>{x.label}</button>)}
        {via && <button className="ea-chip" aria-pressed onClick={() => setVia(null)}>{who(via)} ×</button>}
      </div>

      {data && shown.length === 0 && <p className="mt-8 text-[var(--dim)]">Nada por aquí todavía.</p>}
      <div className="mt-6">
        {groups.map((g) => (
          <section key={g.label} className="ea-day">
            <h2>{g.label}</h2>
            <ol>
              {g.items.map((e) => {
                const href = e.type === "sesion" && e.ref ? `/app/sesiones/${e.ref}` : e.ref && ["nuevo", "corregido", "editado"].includes(e.type) ? `/app?m=${e.ref}` : null;
                const body = (
                  <>
                    <Source name={e.via} size={28} />
                    <span className={`ea-ev ea-ev--${e.type}`}>{line(e)}</span>
                    <time>{new Date(e.at).toLocaleTimeString("es", { hour: "numeric", minute: "2-digit" })}</time>
                  </>
                );
                return <li key={e.id}>{href ? <Link href={href} className="ea-evrow">{body}</Link> : <div className="ea-evrow">{body}</div>}</li>;
              })}
            </ol>
          </section>
        ))}
      </div>
    </>
  );
}
