"use client";
import Illo from "@/components/landing/Illo";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Trail from "./Trail";
import MemoryDrawer from "./MemoryDrawer";
import { api, ago, KIND_LABEL, type Memory } from "./api";
import { Count, KindBadge, PageHead, Panel, Source, changed, useStats } from "./bits";
import { IcActivity, IcConnect, IcMemory, IcSearch, IcSessions } from "./icons";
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
        })
        .catch((e) => setErr(e.message)),
    [],
  );
  useEffect(() => void load(), [load]);

  const pick = useCallback((id: string | null) => router.replace(id ? `/app?m=${id}` : "/app", { scroll: false }), [router]);

  async function ask(e?: React.FormEvent, text = q) {
    e?.preventDefault();
    if (!text.trim()) return setHits(null);
    setQ(text);
    const at = Date.now();
    setCall({ q: text, at });
    const r = await api<{ memories: Hit[] }>(`/api/v1/recall?q=${encodeURIComponent(text)}&limit=5`);
    setHits(r.memories);
    setAsked(text);
    setCall({ q: text, at, ms: Math.max(1, Date.now() - at) });
    load();
    changed();
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (adding.trim().length < 3) return;
    await api("/api/v1/memories", { method: "POST", json: { text: adding, kind: addKind, source: "Escrito a mano" } });
    setAdding("");
    setAddOpen(false);
    load();
    changed();
  }

  const hitSet = useMemo(() => new Set(hits?.map((h) => h.id) || []), [hits]);
  const shown = (memories || []).filter((m) => kind === "todo" || m.kind === kind);
  const top = hits?.[0]?.score || 1;
  const open = memories?.find((m) => m.id === openId) || null;

  const kpis = stats ? ([
    { label: "Recuerdos", n: stats.memories, sub: week ? <><b>+{week}</b> esta semana</> : "ninguno nuevo esta semana", Icon: IcMemory },
    { label: "Sesiones guardadas", n: stats.sessions, sub: "conversaciones con tus IAs", Icon: IcSessions },
    { label: "Consultas", n: stats.recalls, sub: "veces que una IA preguntó", Icon: IcActivity },
    { label: "IAs conectadas", n: stats.connected, sub: `${stats.keys} ${stats.keys === 1 ? "llave activa" : "llaves activas"}`, Icon: IcConnect },
  ] as const) : null;

  return (
    <>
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
      {err && <p className="ea-err mb-4">{err}</p>}

      {kpis && (
        <dl className="ea-kpis">
          {kpis.map(({ label, n, sub, Icon }) => (
            <div key={label} className="ea-kpi">
              <dt><Icon />{label}</dt>
              <dd><Count to={n} /></dd>
              <small>{sub}</small>
            </div>
          ))}
        </dl>
      )}

      {memories && memories.length === 0 && (
        <Panel>
          <Illo name="memory-grid" base="/illos/" label="Una cuadrícula esperando sus primeros recuerdos" className="ea-illo-empty" />
          <EmptyState
            title="Tu memoria empieza con una conversación"
            text="Pega una conversación con cualquier IA y Estela saca lo que vale la pena recordar."
            action={<Button onClick={() => router.push("/app/sesiones?nueva=1")}>Guardar una sesión</Button>}
          />
        </Panel>
      )}

      {memories && memories.length > 0 && (
        <div className="ea-stack">
          <div className="ea-grid ea-grid--3">
            <Panel title="Tu estela" desc="Cada punto es un recuerdo, del más viejo al más nuevo. Los que responden se encienden." flush>
              <Trail memories={memories} hits={hitSet} onPick={pick} />
            </Panel>
            <Panel title="Pregúntale" desc="Como lo haría tu IA desde Claude o Cursor.">
              <form onSubmit={ask} className="flex gap-2">
                <TextField
                  className="min-w-0 flex-1"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="¿Qué base de datos usa?"
                  aria-label="Pregúntale a tu memoria"
                  prefix={<IcSearch />}
                  clearable
                  onClear={() => setHits(null)}
                />
                <Button type="submit" size="sm" disabled={q.trim().length < 2}>Recordar</Button>
              </form>
              {!hits && (
                <div className="ea-asks">
                  {ASKS.map((a) => <Button key={a} variant="ghost" size="sm" onClick={() => ask(undefined, a)}>{a}</Button>)}
                </div>
              )}
              {hits && (
                <div className="mt-3">
                  <p className="mb-1 text-[12.5px] text-[var(--t3)]">{hits.length ? `${hits.length} ${hits.length === 1 ? "recuerdo responde" : "recuerdos responden"}` : "Nada responde todavía"}</p>
                  {hits.map((h, i) => (
                    <button key={h.id} className="ea-hit" onClick={() => pick(h.id)}>
                      <span className="ea-hit__n">{String(i + 1).padStart(2, "0")}</span>
                      <span className="min-w-0">
                        <p>{h.text}</p>
                        <span className="mt-1.5 flex items-center gap-3">
                          <KindBadge kind={h.kind} />
                          <span className="ea-score w-20"><i style={{ width: `${Math.max(12, (h.score / top) * 100)}%` }} /></span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Panel>
          </div>

          {call && hits && (
            <ToolCallCard
              key={call.at}
              name="recall"
              icon={<LogoMark size={16} />}
              status={call.ms ? "success" : "running"}
              startedAt={call.at}
              duration={call.ms}
              summary={hits.length ? `Así le llega a tu IA: ${hits.length} ${hits.length === 1 ? "recuerdo" : "recuerdos"} sobre “${asked}”` : `Así le llega a tu IA: nada sobre “${asked}” todavía`}
              args={{ query: asked, limit: 5 }}
              result={hits.length ? hits.map((h) => ({ id: h.id, kind: h.kind, text: h.text })) : "No hay nada en la memoria sobre eso."}
              maxCodeHeight={280}
            />
          )}

          <Panel
            title="Todo lo que sabe"
            flush
            actions={
              <SegmentedControl
                aria-label="Tipo de recuerdo"
                size="sm"
                value={kind}
                onChange={(v) => setKind(v)}
                options={[
                  { value: "todo" as const, label: "Todo", count: memories.length },
                  ...KINDS.filter((k) => memories.some((m) => m.kind === k)).map((k) => ({ value: k, label: KIND_LABEL[k], count: memories.filter((m) => m.kind === k).length })),
                ]}
              />
            }
          >
            <div className="overflow-x-auto">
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
                    <tr key={m.id} onClick={() => pick(m.id)} aria-current={m.id === openId || undefined}>
                      <td className="is-main">
                        <button className="ea-table__clip text-left" onClick={(e) => { e.stopPropagation(); pick(m.id); }}>{m.text}</button>
                      </td>
                      <td><KindBadge kind={m.kind} /></td>
                      <td className="hide-sm"><span className="src"><Source name={m.source} size={20} />{m.source}</span></td>
                      <td className="num hide-sm">{m.recalls || "—"}</td>
                      <td className="when hide-sm">{ago(m.updatedAt)}{m.history.length ? " · corregido" : ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ea-tfoot">
              <span>{shown.length === memories.length ? `${memories.length} recuerdos` : `${shown.length} de ${memories.length} recuerdos`}</span>
              {stats?.corrected ? <span>{stats.corrected} corregidos a mano o por una sesión nueva</span> : null}
            </div>
          </Panel>
        </div>
      )}

      <Dialog
        open={addOpen}
        onOpenChange={setAddOpen}
        title="Nuevo recuerdo"
        description="Escríbelo como se lo dirías a tu IA. Queda guardado como escrito a mano."
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>Cancelar</Button>
            <Button type="submit" form="nuevo-recuerdo" disabled={adding.trim().length < 3}>Guardar recuerdo</Button>
          </>
        }
      >
        <form id="nuevo-recuerdo" onSubmit={add} className="flex flex-col gap-3">
          <TextField label="Recuerdo" value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="Prefiere respuestas cortas" autoFocus />
          <Select label="Tipo" value={addKind} onChange={(v) => setAddKind(v as Memory["kind"])} options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))} />
        </form>
      </Dialog>

      <MemoryDrawer memory={open} onClose={() => pick(null)} onChange={load} />
    </>
  );
}

export default function MemoryView() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
