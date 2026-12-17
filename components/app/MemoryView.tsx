"use client";
import "./v16-shell.css";
import Illo from "@/components/landing/Illo";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import MiniGraph from "./MiniGraph";
import Link from "next/link";
import MemoryDrawer from "./MemoryDrawer";
import { api, ago, errMsg, plural, KIND_LABEL, type Memory } from "./api";
import { Count, KindBadge, PageHead, Panel, Source, changed, useStats } from "./bits";
import { IcSearch } from "./icons";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { ToolCallCard } from "@/components/ui/tool-call-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { LogoMark } from "@/components/landing/Logo";

type Hit = { id: string; text: string; kind: Memory["kind"]; source: string; score: number };
const KINDS = Object.keys(KIND_LABEL) as Memory["kind"][];
const ASKS = ["¿Qué base de datos usa?", "¿Cómo le gustan las respuestas?", "¿Quién hace el diseño?"];


function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const stats = useStats();
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [call, setCall] = useState<{ q: string; at: number; ms?: number } | null>(null);
  const [kind, setKind] = useState<Memory["kind"] | "todo">("todo");
  const [adding, setAdding] = useState("");
  const [addKind, setAddKind] = useState<Memory["kind"]>("dato");
  const [err, setErr] = useState("");
  const [askErr, setAskErr] = useState("");
  const [addErr, setAddErr] = useState("");
  const [addBusy, setAddBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [week, setWeek] = useState(0);
  const openId = params.get("m");

  const load = useCallback(
    () =>
      api<{ memories: Memory[] }>("/api/v1/memories")
        .then((r) => {
          const since = Date.now() - 7 * 864e5;
          setWeek(r.memories.filter((m) => +new Date(m.createdAt) > since).length);
          setMemories(r.memories);
          setErr("");
        })
        .catch((e) => setErr(errMsg(e))),
    [],
  );
  useEffect(() => void load(), [load]);

  const pick = useCallback((id: string | null) => router.replace(id ? `/app?m=${id}` : "/app", { scroll: false }), [router]);

  // peek=1: probar desde aquí no cuenta como una consulta de una IA ni cambia las cifras.
  async function ask(e?: React.FormEvent, text = q) {
    e?.preventDefault();
    if (!text.trim()) return setHits(null);
    setQ(text);
    setAskErr("");
    const at = Date.now();
    setCall({ q: text, at });
    try {
      const r = await api<{ memories: Hit[] }>(`/api/v1/recall?peek=1&q=${encodeURIComponent(text)}&limit=5`);
      setHits(r.memories);
      setAsked(text);
      setCall({ q: text, at, ms: Math.max(1, Date.now() - at) });
    } catch (e) {
      setCall(null);
      setAskErr(errMsg(e));
    }
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (addBusy || adding.trim().length < 3) return;
    setAddErr("");
    setAddBusy(true);
    try {
      await api("/api/v1/memories", { method: "POST", json: { text: adding, kind: addKind, source: "Escrito a mano" } });
      setAdding("");
      setAddOpen(false);
      load();
      changed();
    } catch (e) {
      setAddErr(errMsg(e));
    } finally {
      setAddBusy(false);
    }
  }

  const hitSet = useMemo(() => new Set(hits?.map((h) => h.id) || []), [hits]);
  const shown = (memories || []).filter((m) => kind === "todo" || m.kind === kind);
  const top = hits?.[0]?.score || 1;
  const open = memories?.find((m) => m.id === openId) || null;

  const kpis = stats ? ([
    { label: "Recuerdos", n: stats.memories, sub: week ? <><b>+{week}</b> esta semana</> : "nada nuevo esta semana" },
    { label: "Sesiones", n: stats.sessions, sub: "conversaciones guardadas" },
    { label: "Consultas", n: stats.recalls, sub: "veces que una IA preguntó" },
    { label: "IAs conectadas", n: stats.connected, sub: `${stats.keys} ${stats.keys === 1 ? "llave activa" : "llaves activas"}` },
  ] as const) : null;
  const kindOpts = memories ? [
    { value: "todo" as const, label: "Todo", count: memories.length },
    ...KINDS.filter((k) => memories.some((m) => m.kind === k)).map((k) => ({ value: k, label: KIND_LABEL[k], count: memories.filter((m) => m.kind === k).length })),
  ] : [];

  return (
    <div className="ea-memv ea-fill">
      <PageHead
        title="Memoria"
        desc="Todo lo que tus IAs saben de ti, en un solo lugar."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => router.push("/app/sesiones?nueva=1")}>Guardar sesión</Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>Nuevo recuerdo</Button>
          </>
        }
      />
      {err && <p className="ea-err">{err}</p>}

      {kpis && (
        <dl className="ea-mstrip">
          {kpis.map(({ label, n, sub }) => (
            <div key={label}>
              <span>
                <dt>{label}</dt>
                <small>{sub}</small>
              </span>
              <dd><Count to={n} /></dd>
            </div>
          ))}
        </dl>
      )}

      {memories && memories.length === 0 && (
        <Panel className="ea-fill ea-mempty">
          <Illo name="memory-grid" base="/illos/" label="Una cuadrícula esperando sus primeros recuerdos" className="ea-illo-empty" />
          <EmptyState
            title="Tu memoria empieza con una conversación"
            text="Pega una conversación con cualquier IA y Estela saca lo que vale la pena recordar."
            action={<Button onClick={() => router.push("/app/sesiones?nueva=1")}>Guardar una sesión</Button>}
          />
        </Panel>
      )}

      {memories && memories.length > 0 && (
        <>
          <div className="ea-mrow">
            <section className="ea-panel ea-mtrail" aria-label="Tu grafo">
              <header className="ea-mhd">
                <h2>Tu grafo</h2>
                <p>{hits?.length ? `${hits.length} ${hits.length === 1 ? "punto encendido" : "puntos encendidos"}` : <Link href="/app/grafo" className="ea-mhd__go">Abrir en grande</Link>}</p>
              </header>
              <MiniGraph version={memories.length} hits={hitSet} onPick={pick} />
            </section>

            <section className="ea-panel ea-mask" aria-label="Pregúntale">
              <form onSubmit={ask} className="ea-mhd ea-mask__form">
                <h2>Pregúntale</h2>
                <TextField
                  className="ea-mask__field"
                  size="sm"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Pregunta como lo haría tu IA"
                  aria-label="Pregúntale a tu memoria"
                  prefix={<IcSearch />}
                  clearable
                  onClear={() => { setHits(null); setCall(null); }}
                />
                <Button type="submit" size="sm" variant="secondary" disabled={q.trim().length < 2}>Recordar</Button>
              </form>
              <div className="ea-mask__body ea-scroll">
                {askErr && <p className="ea-err" role="alert">{askErr}</p>}
                {!hits && (
                  <div className="ea-mask__try">
                    <p>Prueba con</p>
                    {ASKS.map((a) => (
                      <button key={a} type="button" className="ea-mask__ask" onClick={() => ask(undefined, a)}>
                        <IcSearch size={14} />
                        <span>{a}</span>
                      </button>
                    ))}
                  </div>
                )}
                {call && hits && (
                  <ToolCallCard
                    key={call.at}
                    name="recall"
                    icon={<LogoMark size={14} />}
                    status={call.ms ? "success" : "running"}
                    startedAt={call.at}
                    duration={call.ms}
                    summary={hits.length ? `${hits.length} ${hits.length === 1 ? "recuerdo" : "recuerdos"} · así le llega a tu IA` : "nada todavía · así le llega a tu IA"}
                    args={{ query: asked, limit: 5 }}
                    result={hits.length ? hits.map((h) => ({ id: h.id, kind: h.kind, text: h.text })) : "No hay nada en la memoria sobre eso."}
                    maxCodeHeight={160}
                  />
                )}
                {hits && hits.length === 0 && <p className="ea-mask__none">Nada en tu memoria responde a eso todavía.</p>}
                {hits && hits.length > 0 && (
                  <ol className="ea-mask__hits">
                    {hits.map((h, i) => (
                      <li key={h.id}>
                        <button type="button" onClick={() => pick(h.id)} title={h.text}>
                          <span className="ea-mask__n">{String(i + 1).padStart(2, "0")}</span>
                          <span className="ea-mask__t">{h.text}</span>
                          <span className={`ea-dot ea-dot--${h.kind}`} title={KIND_LABEL[h.kind]} />
                          <span className="ea-score"><i style={{ width: `${Math.max(12, (h.score / top) * 100)}%` }} /></span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          </div>

          <section className="ea-panel ea-mtable ea-fill" aria-label="Todo lo que sabe">
            <header className="ea-mhd">
              <h2>Todo lo que sabe</h2>
              <SegmentedControl aria-label="Tipo de recuerdo" size="sm" value={kind} onChange={(v) => setKind(v)} options={kindOpts} />
            </header>
            <div className="ea-mtable__rows ea-scroll">
              <table className="ea-table">
                <thead>
                  <tr>
                    <th>Recuerdo</th>
                    <th>Tipo</th>
                    <th className="hide-sm">Viene de</th>
                    <th className="num hide-sm">Usado</th>
                    <th className="hide-sm">Actualizado</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((m) => (
                    <tr key={m.id} onClick={() => pick(m.id)} aria-current={m.id === openId || undefined} className={hitSet.has(m.id) ? "is-hit" : undefined}>
                      <td className="is-main">
                        <button className="ea-table__clip text-left" title={m.text} onClick={(e) => { e.stopPropagation(); pick(m.id); }}>{m.text}</button>
                      </td>
                      <td><KindBadge kind={m.kind} /></td>
                      <td className="hide-sm"><span className="src"><Source name={m.source} size={18} />{m.source}</span></td>
                      <td className="num hide-sm">{m.recalls || "—"}</td>
                      <td className="when hide-sm">{ago(m.updatedAt)}{m.history.length ? " · corregido" : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="ea-tfoot">
              <span>{shown.length === memories.length ? plural(memories.length, "recuerdo", "recuerdos") : `${shown.length} de ${plural(memories.length, "recuerdo", "recuerdos")}`}</span>
              {stats?.corrected ? <span>{stats.corrected} {stats.corrected === 1 ? "corregido" : "corregidos"} a mano o por una sesión nueva</span> : null}
            </footer>
          </section>
        </>
      )}

      <Dialog
        open={addOpen}
        onOpenChange={(o) => { setAddOpen(o); if (!o) setAddErr(""); }}
        title="Nuevo recuerdo"
        description="Escríbelo como se lo dirías a tu IA. Queda guardado como escrito a mano."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAddOpen(false)}>Cancelar</Button>
            <Button type="submit" size="sm" form="nuevo-recuerdo" loading={addBusy} disabled={adding.trim().length < 3}>Guardar recuerdo</Button>
          </>
        }
      >
        <form id="nuevo-recuerdo" onSubmit={add} className="flex flex-col gap-3">
          <TextField label="Recuerdo" value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="Prefiere respuestas cortas" autoFocus hint={adding.trim() && adding.trim().length < 3 ? "Escribe al menos 3 letras para guardarlo." : undefined} />
          <Select label="Tipo" value={addKind} onChange={(v) => setAddKind(v as Memory["kind"])} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
          {addErr && <p className="ea-err" role="alert">{addErr}</p>}
        </form>
      </Dialog>

      <MemoryDrawer memory={open} onClose={() => pick(null)} onChange={load} />
    </div>
  );
}

export default function MemoryView() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
