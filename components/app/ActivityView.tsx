"use client";
import Link from "next/link";
import { Fragment, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { api, errMsg, plural } from "./api";
import { PageHead, Source, who } from "./bits";
import { EmptyState } from "@/components/ui/empty-state";
import { IcChevron } from "./icons";

type Ev = { id: string; at: string; type: "sesion" | "nuevo" | "corregido" | "editado" | "olvidado" | "consulta" | "llave" | "borrado"; via: string; text: string; ref?: string; n?: number; ms?: number; hits?: { id: string; text: string; kind: string }[] };
const FILTERS = [
  { id: "todo", label: "Todo", types: null },
  { id: "consulta", label: "Consultas", types: ["consulta"] },
  { id: "aprende", label: "Lo que aprendió", types: ["sesion", "nuevo"] },
  { id: "cambio", label: "Cambios", types: ["corregido", "editado", "olvidado", "borrado"] },
] as const;
// Lo que de verdad hizo la IA: una llamada a la herramienta de Estela, o un cambio en la memoria.
const TAG: Record<Ev["type"], string> = { consulta: "recall", sesion: "save_session", nuevo: "nuevo", corregido: "corregido", editado: "editado", olvidado: "olvidado", borrado: "borrado", llave: "llave" };

function result(e: Ev) {
  if (e.type === "consulta") return e.n ? plural(e.n, "recuerdo", "recuerdos") : "nada";
  if (e.type === "sesion") return e.n ? plural(e.n, "nuevo", "nuevos") : "nada nuevo";
  return "";
}

function dayLabel(iso: string) {
  const d = new Date(iso), t = new Date();
  const days = Math.round((new Date(t.toDateString()).getTime() - new Date(d.toDateString()).getTime()) / 864e5);
  if (days === 0) return "Hoy";
  if (days === 1) return "Ayer";
  const s = d.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
  return s.charAt(0).toUpperCase() + s.slice(1);
}
// El día en la hora de la persona, igual que lo cuenta el servidor con ?tz.
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function ActivityView() {
  const router = useRouter();
  const [data, setData] = useState<{ events: Ev[]; days: Record<string, number>; now: number } | null>(null);
  const [f, setF] = useState<(typeof FILTERS)[number]["id"]>("todo");
  const [via, setVia] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api<{ events: Ev[]; days: Record<string, number> }>(`/api/v1/activity?limit=300&tz=${new Date().getTimezoneOffset()}`)
      .then((r) => setData({ ...r, now: Date.now() }))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  const events = useMemo(() => data?.events || [], [data]);
  const vias = useMemo(() => [...new Set(events.map((e) => e.via))], [events]);
  const types = FILTERS.find((x) => x.id === f)!.types as readonly string[] | null;
  const shown = events.filter((e) => (!types || types.includes(e.type)) && (!via || e.via === via));
  const groups: { label: string; items: Ev[] }[] = [];
  for (const e of shown) {
    const label = dayLabel(e.at);
    if (groups.at(-1)?.label !== label) groups.push({ label, items: [] });
    groups.at(-1)!.items.push(e);
  }

  // Los últimos 35 días, en barras: más alta, más pasó ese día.
  const cells = Array.from({ length: 35 }, (_, i) => {
    const d = new Date((data?.now || 0) - (34 - i) * 864e5);
    const k = dayKey(d);
    return { k, n: data?.days[k] || 0, d };
  });
  const max = Math.max(1, ...cells.map((c) => c.n));
  const asks = events.filter((e) => e.type === "consulta");
  const first = cells[0]?.d, total = cells.reduce((a, c) => a + c.n, 0);
  const fmt = (d?: Date) => (d ? d.toLocaleDateString("es", { day: "numeric", month: "short" }) : "");
  const asking = vias.filter((v) => v !== "Web").map((v) => ({ v, n: asks.filter((e) => e.via === v).length })).sort((a, b) => b.n - a.n);
  const most = Math.max(1, ...asking.map((a) => a.n));

  return (
    <div className="ea-page">
      <PageHead title="Actividad" desc="Cada vez que una IA pregunta, guarda o corrige algo, queda aquí con su llave." />
      {err && <p className="ea-err ea-err--bar" role="alert">{err}</p>}

      <section className="ax-top" style={{ visibility: data ? undefined : "hidden" }}>
        <div className="ax-chart">
          <header>
            <span>Últimos 35 días</span>
            <b>{plural(total, "movimiento", "movimientos")}</b>
          </header>
          <div className="ax-bars" role="img" aria-label={`Actividad por día en los últimos 35 días: ${total} en total`}>
            {cells.map((c) => (
              <i key={c.k} title={`${fmt(c.d)}: ${c.n}`} className={c.n ? "is-on" : ""}>
                <b style={{ height: c.n ? `${Math.max(8, (c.n / max) * 100)}%` : undefined }} />
              </i>
            ))}
          </div>
          <div className="ax-axis"><span>{fmt(first)}</span><span>Hoy</span></div>
        </div>
        <div className="ax-who">
          <header>
            <span>Quién pregunta</span>
            {via && <button type="button" onClick={() => setVia(null)}>Ver todo</button>}
          </header>
          <div className="ax-who__list ea-scroll">
            {asking.map(({ v, n }) => (
              <button key={v} type="button" className="ax-who__row" aria-pressed={via === v} onClick={() => setVia(via === v ? null : v)} title={via === v ? "Toca otra vez para ver todo" : `Ver solo lo de ${v}`}>
                <Source name={v} size={14} />
                <span className="ax-who__name">{v}</span>
                <span className="ax-who__bar" aria-hidden="true"><i style={{ width: `${(n / most) * 100}%` }} /></span>
                <em>{n}</em>
              </button>
            ))}
            {asking.length === 0 && <p className="ax-who__none">Ninguna IA ha preguntado todavía. <Link href="/app/conectar" className="ea-link">Conecta una</Link>.</p>}
          </div>
        </div>
      </section>

      <div className="ea-bar">
        <div className="ea-tabs" role="tablist" aria-label="Qué ver">
          {FILTERS.map((x) => {
            const n = events.filter((e) => (!x.types || (x.types as readonly string[]).includes(e.type)) && (!via || e.via === via)).length;
            return (
              <button key={x.id} type="button" role="tab" aria-selected={f === x.id} onClick={() => setF(x.id)}>
                {x.label}<em>{n}</em>
              </button>
            );
          })}
        </div>
        {via && (
          <button type="button" className="ea-chip" onClick={() => setVia(null)} aria-label={`Quitar el filtro de ${who(via)}`}>
            <Source name={via} size={14} />{who(via)}
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
          </button>
        )}
      </div>

      <div className="ea-body">
        {data && shown.length === 0 && (
          <div className="ea-body--empty">
            <EmptyState title="Nada por aquí todavía" text="Cuando una IA pregunte o guarde algo con su llave, aparece aquí." action={<Button size="sm" onClick={() => router.push("/app/conectar")}>Conectar una IA</Button>} />
          </div>
        )}
        {shown.length > 0 && (
          <table className="ea-table ax-log">
            <thead>
              <tr>
                <th className="ax-col-t">Hora</th>
                <th className="ax-col-ia hide-sm">IA</th>
                <th className="ax-col-ev hide-sm">Evento</th>
                <th>Consulta</th>
                <th className="ax-col-r num">Resultado</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <Fragment key={g.label}>
                  <tr className="ax-day"><td colSpan={5}>{g.label}</td></tr>
                  {g.items.map((e) => {
                    const time = new Date(e.at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
                    const call = e.type === "consulta" || e.type === "sesion";
                    const href = e.ref && ["nuevo", "corregido", "editado"].includes(e.type) ? `/app/memoria?m=${e.ref}` : null;
                    const isOpen = call && openId === e.id;
                    const args = e.type === "consulta" ? { query: e.text } : { title: e.text };
                    const got = e.type === "consulta"
                      ? (e.hits?.length ? e.hits.map((h) => ({ kind: h.kind, text: h.text })) : plural(e.n || 0, "recuerdo", "recuerdos"))
                      : { nuevos: e.n || 0 };
                    return (
                      <Fragment key={e.id}>
                        <tr
                          className={`ax-row${isOpen ? " is-open" : ""}${call || href ? "" : " is-static"}`}
                          onClick={() => (call ? setOpenId(isOpen ? null : e.id) : href ? router.push(href) : undefined)}
                        >
                          <td className="ax-col-t"><time dateTime={e.at}>{time}</time></td>
                          <td className="ax-col-ia hide-sm"><span className="ea-src-cell"><Source name={e.via} size={14} />{who(e.via)}</span></td>
                          <td className="ax-col-ev hide-sm"><span className={`ax-tag ax-tag--${e.type}`}>{TAG[e.type]}</span></td>
                          <td className="is-main">
                            {call ? (
                              <button type="button" className="ax-q" aria-expanded={isOpen} onClick={(ev) => { ev.stopPropagation(); setOpenId(isOpen ? null : e.id); }}>
                                <IcChevron size={12} />
                                <span className="ea-clip">{e.type === "consulta" ? `“${e.text}”` : e.text}</span>
                              </button>
                            ) : href ? (
                              <Link href={href} className="ax-q ea-clip" onClick={(ev) => ev.stopPropagation()}>{e.text}</Link>
                            ) : (
                              <span className="ax-q ea-clip">{e.text}</span>
                            )}
                          </td>
                          <td className="ax-col-r num">
                            {result(e) || <span className="ax-dim">—</span>}
                            {e.ms ? <small>{e.ms} ms</small> : null}
                          </td>
                        </tr>
                        {isOpen && (
                          <tr className="ax-detail">
                            <td colSpan={5}>
                              <div className="ax-detail__grid">
                                <div>
                                  <h4>Lo que mandó · {TAG[e.type]}</h4>
                                  <pre>{JSON.stringify(args, null, 2)}</pre>
                                </div>
                                <div>
                                  <h4>Lo que recibió</h4>
                                  <pre>{typeof got === "string" ? got : JSON.stringify(got, null, 2)}</pre>
                                </div>
                              </div>
                              {e.type === "sesion" && e.ref && <Link href={`/app/sesiones/${e.ref}`} className="ea-link">Ver la sesión</Link>}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && (
        <footer className="ea-foot">
          <span>{shown.length === events.length ? plural(events.length, "evento", "eventos") : `${shown.length} de ${plural(events.length, "evento", "eventos")}`}</span>
          <span>Lo más nuevo arriba</span>
        </footer>
      )}
    </div>
  );
}
