"use client";
import "./graph.css";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { aiName, api, ago, errMsg, plural, KIND_LABEL, type Memory } from "./api";
import { PageHead, Source } from "./bits";
import { IcSearch, IcClose } from "./icons";
import type { Node, Link as GLink } from "./GraphCanvas";

const GraphCanvas = dynamic(() => import("./GraphCanvas"), { ssr: false, loading: () => <div className="eg-wait">Cargando tu grafo…</div> });

const KINDS = Object.keys(KIND_LABEL) as Memory["kind"][];

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export default function GraphView() {
  const [data, setData] = useState<{ nodes: Node[]; links: GLink[] } | null>(null);
  const [q, setQ] = useState("");
  const [off, setOff] = useState<Set<string>>(new Set());
  const [pick, setPick] = useState<Node | null>(null);
  const [until, setUntil] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    api<{ nodes: Node[]; links: GLink[] }>("/api/v1/graph")
      .then((r) => setData({ ...r, nodes: r.nodes.map((n) => (n.type === "ia" ? { ...n, label: aiName(n.label) } : n)) }))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  const lit = useMemo(() => {
    const t = norm(q.trim());
    if (t.length < 2 || !data) return null;
    return new Set(data.nodes.filter((n) => norm(n.label).includes(t)).map((n) => n.id));
  }, [q, data]);

  const count = useMemo(() => {
    const c: Record<string, number> = {};
    for (const n of data?.nodes || []) if (n.type === "recuerdo") c[n.kind!] = (c[n.kind!] || 0) + 1;
    return c;
  }, [data]);

  const near = useMemo(() => {
    if (!pick || !data) return [];
    const ids = new Set<string>();
    for (const l of data.links) {
      const s = typeof l.source === "string" ? l.source : l.source.id;
      const t = typeof l.target === "string" ? l.target : l.target.id;
      if (s === pick.id) ids.add(t);
      if (t === pick.id) ids.add(s);
    }
    return data.nodes.filter((n) => ids.has(n.id));
  }, [pick, data]);

  // Línea de tiempo: del primer recuerdo a hoy.
  const span = useMemo(() => {
    const t = (data?.nodes || []).filter((n) => n.born).map((n) => Date.parse(n.born!));
    return t.length ? { from: Math.min(...t), to: Math.max(...t) } : null;
  }, [data]);

  useEffect(() => {
    if (!playing || !span) return;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 7000);
      setUntil(span.from + (span.to - span.from) * k);
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        setPlaying(false);
        setUntil(null);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, span]);

  const memCount = data?.nodes.filter((n) => n.type === "recuerdo").length ?? 0;
  const linkCount = data?.links.filter((l) => l.type === "tema").length ?? 0;

  return (
    <>
      <PageHead title="Grafo" desc="Cada recuerdo, de qué IA y de qué sesión vino, y con cuáles comparte tema." />
      <div className="eg ea-fill">
        <div className="eg-stage">
          {data && data.nodes.length > 1 ? (
            <GraphCanvas data={data} lit={lit} off={off} pick={pick?.id ?? null} onPick={setPick} until={until} />
          ) : data ? (
            <div className="eg-wait">Guarda una sesión y aquí aparece tu grafo.</div>
          ) : err ? (
            <div className="eg-wait ea-err" role="alert">{err}</div>
          ) : null}
          <div className="eg-hud">
            <span>{plural(memCount, "recuerdo", "recuerdos")}</span>
            <span>{plural(linkCount, "conexión", "conexiones")} entre temas</span>
          </div>
          {span && span.to > span.from && (
            <div className="eg-time">
              <button type="button" className="eg-time__play" onClick={() => (playing ? (setPlaying(false), setUntil(null)) : setPlaying(true))} aria-label={playing ? "Parar" : "Ver cómo creció tu memoria"}>
                {playing ? <span className="eg-time__stop" /> : <span className="eg-time__tri" />}
              </button>
              <input
                type="range"
                min={span.from}
                max={span.to}
                step={(span.to - span.from) / 200}
                value={until ?? span.to}
                onChange={(e) => {
                  setPlaying(false);
                  const v = +e.target.value;
                  setUntil(v >= span.to ? null : v);
                }}
                aria-label="Línea de tiempo"
              />
              <span className="eg-time__day">{until == null ? "Hoy" : new Date(until).toLocaleDateString("es", { day: "numeric", month: "short" })}</span>
            </div>
          )}
        </div>

        <aside className="eg-side">
          <label className="eg-search">
            <IcSearch />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca en el grafo" aria-label="Buscar en el grafo" />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Borrar búsqueda"><IcClose size={14} /></button>
            )}
          </label>
          {lit && <p className="eg-note">{lit.size ? `${lit.size} ${lit.size === 1 ? "punto encendido" : "puntos encendidos"}` : "Nada coincide"}</p>}

          <div className="eg-sec">
            <h3>Tipos</h3>
            <ul className="eg-kinds">
              {KINDS.map((k) => (
                <li key={k}>
                  <button type="button" aria-pressed={!off.has(k)} onClick={() => setOff((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; })}>
                    <i className={`eg-dot eg-dot--${k}`} />
                    <span>{KIND_LABEL[k]}</span>
                    <b>{count[k] || 0}</b>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="eg-sec eg-pick">
            {pick ? (
              <>
                <h3>{pick.type === "recuerdo" ? KIND_LABEL[pick.kind as Memory["kind"]] : pick.type === "sesion" ? "Sesión" : pick.type === "ia" ? "IA" : "Centro"}</h3>
                <p className="eg-pick__text">{pick.label}</p>
                {pick.type !== "yo" && (
                  <p className="eg-pick__meta">
                    {pick.source && <><Source name={pick.source} size={16} /> {aiName(pick.source)}</>}
                    {pick.at && <> · {ago(pick.at)}</>}
                    {pick.type === "recuerdo" && <> · usado {pick.recalls || 0} {pick.recalls === 1 ? "vez" : "veces"}</>}
                  </p>
                )}
                {pick.type === "sesion" && <Link className="eg-pick__go" href={`/app/sesiones/${pick.id}`}>Abrir la sesión</Link>}
                {near.length > 0 && (
                  <>
                    <h4>Conectado con</h4>
                    <ul className="eg-near">
                      {near.slice(0, 7).map((n) => (
                        <li key={n.id}><button type="button" onClick={() => setPick(n)}><i className={`eg-dot eg-dot--${n.type === "recuerdo" ? n.kind : n.type}`} />{n.label}</button></li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            ) : (
              <p className="eg-hint">Toca un punto para ver qué es y con qué se conecta.</p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
