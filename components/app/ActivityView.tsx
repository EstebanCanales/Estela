"use client";
import "./v16-pages.css";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, errMsg, plural } from "./api";
import { PageHead, Source, who } from "./bits";
import { ToolCallCard } from "@/components/ui/tool-call-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { EmptyState } from "@/components/ui/empty-state";

const NAMES = /^(Diego|Laura|Esteban|Estela|Next|Postgres|Prisma|Stripe|TypeScript|MongoDB|Claude|Cursor|Gemini)\b/;
function lowerStart(t: string) {
  return NAMES.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
}

type Ev = { id: string; at: string; type: "sesion" | "nuevo" | "corregido" | "editado" | "olvidado" | "consulta" | "llave" | "borrado"; via: string; text: string; ref?: string; n?: number; ms?: number; hits?: { id: string; text: string; kind: string }[] };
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
  const router = useRouter();
  const [data, setData] = useState<{ events: Ev[]; days: Record<string, number>; now: number } | null>(null);
  const [f, setF] = useState<(typeof FILTERS)[number]["id"]>("todo");
  const [via, setVia] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api<{ events: Ev[]; days: Record<string, number> }>(`/api/v1/activity?limit=300&tz=${new Date().getTimezoneOffset()}`)
      .then((r) => setData({ ...r, now: Date.now() }))
      .catch((e) => setErr(errMsg(e)));
  }, []);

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

  const first = cells[0]?.d, total = cells.reduce((a, c) => a + c.n, 0);
  const fmt = (d?: Date) => (d ? d.toLocaleDateString("es", { day: "numeric", month: "short" }) : "");
  const asking = vias.filter((v) => v !== "Web");

  return (
    <>
      <PageHead title="Actividad" desc="Cada vez que una IA pregunta, guarda o corrige algo, queda aquí con su llave." />
      {err && <p className="ea-err" role="alert">{err}</p>}

      <section className="ea-panel ea-ax" style={{ visibility: data ? undefined : "hidden" }}>
        <div className="ea-ax__cell">
          <header className="ea-ax__head">
            <h2>Últimos 35 días</h2>
            <span>{total} {total === 1 ? "movimiento" : "movimientos"}</span>
          </header>
          <div className="ea-ax__strip" role="img" aria-label={`Actividad por día en los últimos 35 días: ${total} en total`}>
            {cells.map((c) => (
              <i key={c.k} title={`${fmt(c.d)}: ${c.n}`} style={{ ["--k" as string]: c.n ? 0.3 + (0.7 * c.n) / max : 0 }} className={c.n ? "is-on" : ""} />
            ))}
          </div>
          <div className="ea-ax__axis"><span>{fmt(first)}</span><span>Hoy</span></div>
        </div>
        <div className="ea-ax__cell">
          <header className="ea-ax__head">
            <h2>Quién pregunta más</h2>
            <span>{via ? "Toca otra vez para ver todo" : "Toca una IA para ver solo lo suyo"}</span>
          </header>
          <div className="ea-ax__who">
            {asking.map((v) => {
              const n = asks.filter((e) => e.via === v).length;
              return (
                <button key={v} className="ea-ax__row" aria-pressed={via === v} onClick={() => setVia(via === v ? null : v)}>
                  <Source name={v} size={20} /><span className="ea-ax__name">{v}</span>
                  <span className="ea-ax__bar"><i style={{ width: `${(n / Math.max(1, asks.length)) * 100}%` }} /></span>
                  <em>{n}</em>
                </button>
              );
            })}
            {asking.length === 0 && <p className="ea-ax__none">Ninguna IA ha preguntado todavía. <Link href="/app/conectar" className="ea-link">Conecta una</Link>.</p>}
          </div>
        </div>
      </section>

      <section className="ea-panel ea-fill ea-ax__events">
        <div className="ea-ax__bar-top">
          <SegmentedControl
            aria-label="Qué ver"
            size="sm"
            variant="underline"
            value={f}
            onChange={(v) => setF(v)}
            options={FILTERS.map((x) => ({ value: x.id, label: x.label, count: (data?.events || []).filter((e) => (!x.types || (x.types as readonly string[]).includes(e.type)) && (!via || e.via === via)).length }))}
          />
          {via && (
            <button type="button" className="ea-ax__chip" aria-pressed onClick={() => setVia(null)} aria-label={`Quitar el filtro de ${who(via)}`}>
              <Source name={via} size={16} />{who(via)}
              <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
            </button>
          )}
        </div>
        <div className="ea-ax__list ea-scroll">
          {data && shown.length === 0 && (
            <div className="py-8">
              <EmptyState title="Nada por aquí todavía" text="Cuando una IA pregunte o guarde algo con su llave, aparece aquí." action={<Button onClick={() => router.push("/app/conectar")}>Conectar una IA</Button>} />
            </div>
          )}
          {groups.map((g) => (
            <section key={g.label} className="ea-ax__day">
              <h3>{g.label.charAt(0).toUpperCase() + g.label.slice(1)}</h3>
              <ol>
                {g.items.map((e) => {
                  const time = new Date(e.at).toLocaleTimeString("es", { hour: "numeric", minute: "2-digit" });
                  if (e.type === "consulta" || e.type === "sesion") {
                    // Lo que de verdad hizo la IA: una llamada a la herramienta de Estela, con lo que mandó y lo que recibió.
                    const tool = e.type === "consulta" ? "recall" : "save_session";
                    const args = e.type === "consulta" ? { query: e.text } : { title: e.text };
                    const result = e.type === "consulta"
                      ? (e.hits?.length ? e.hits.map((h) => ({ kind: h.kind, text: h.text })) : plural(e.n || 0, "recuerdo", "recuerdos"))
                      : { nuevos: e.n || 0 };
                    return (
                      <li key={e.id} className="ea-ax__call">
                        <ToolCallCard name={tool} icon={<Source name={e.via} size={24} />} status="success" duration={e.ms} summary={<span className={`ea-ev ea-ev--${e.type}`}>{line(e)}</span>} args={args} result={result} maxCodeHeight={220} />
                        <time className="ea-ax__time">{time}</time>
                        {e.type === "sesion" && e.ref && <Link href={`/app/sesiones/${e.ref}`} className="ea-ax__link">Ver la sesión</Link>}
                      </li>
                    );
                  }
                  const href = e.ref && ["nuevo", "corregido", "editado"].includes(e.type) ? `/app?m=${e.ref}` : null;
                  const body = (
                    <>
                      <Source name={e.via} size={24} />
                      <span className={`ea-ev ea-ev--${e.type}`}>{line(e)}</span>
                      <time>{time}</time>
                    </>
                  );
                  return <li key={e.id}>{href ? <Link href={href} className="ea-ax__row2">{body}</Link> : <div className="ea-ax__row2">{body}</div>}</li>;
                })}
              </ol>
            </section>
          ))}
        </div>
      </section>
    </>
  );
}
