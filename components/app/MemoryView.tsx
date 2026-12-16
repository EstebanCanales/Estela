"use client";
import Illo from "@/components/landing/Illo";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Trail from "./Trail";
import MemoryDrawer from "./MemoryDrawer";
import { api, ago, KIND_LABEL, type Memory } from "./api";
import { Count, KindBadge, Source, changed, useStats } from "./bits";
import { Button } from "@/components/ui/button";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { ToolCallCard } from "@/components/ui/tool-call-card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { LogoMark } from "@/components/landing/Logo";

type Hit = { id: string; text: string; kind: Memory["kind"]; source: string; score: number };
const KINDS = Object.keys(KIND_LABEL) as Memory["kind"][];
const ASKS = ["¿Qué base de datos usa?", "¿Cómo le gustan las respuestas?", "¿Quién hace el diseño?"];

const SearchIcon = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" strokeLinecap="round" />
  </svg>
);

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
  const openId = params.get("m");

  const load = useCallback(() => api<{ memories: Memory[] }>("/api/v1/memories").then((r) => setMemories(r.memories)).catch((e) => setErr(e.message)), []);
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
    load();
    changed();
  }

  const hitSet = useMemo(() => new Set(hits?.map((h) => h.id) || []), [hits]);
  const shown = (memories || []).filter((m) => kind === "todo" || m.kind === kind);
  const top = hits?.[0]?.score || 1;
  const open = memories?.find((m) => m.id === openId) || null;

  return (
    <>
      <div className="ea-kick">Memoria</div>
      <h1 className="ea-h1 mt-3">
        Tu <em>estela.</em>
      </h1>
      <p className="ea-sub">
        {memories === null ? "Cargando…" : memories.length ? "Todo lo que tus IAs saben de ti, en un solo lugar. Toca un punto para verlo." : "Todavía no hay recuerdos. Guarda tu primera sesión."}
      </p>
      {err && <p className="ea-err mt-4">{err}</p>}

      {stats && stats.memories > 0 && (
        <div className="ea-stats">
          {([
            [stats.memories, "recuerdos"],
            [stats.sessions, "sesiones guardadas"],
            [stats.recalls, "veces que te consultaron"],
            [stats.connected, "IAs conectadas"],
          ] as const).map(([n, label]) => (
            <Card key={label} className="ea-stat">
              <CardHeader titleAs="p" title={<span className="ea-num"><Count to={n} /></span>} description={label} />
            </Card>
          ))}
        </div>
      )}

      {memories && memories.length > 0 && <Trail memories={memories} hits={hitSet} onPick={pick} />}

      {memories && memories.length === 0 && (
        <div className="mt-10">
          <Illo name="memory-grid" base="/illos/" label="Una cuadrícula esperando sus primeros recuerdos" className="ea-illo-empty" />
          <EmptyState
            title="Tu estela empieza con una conversación"
            text="Pega una conversación con cualquier IA y Estela saca lo que vale la pena recordar."
            action={<Button onClick={() => router.push("/app/sesiones")}>Guardar una sesión</Button>}
          />
        </div>
      )}

      {memories && memories.length > 0 && (
        <>
          <section className="ea-ask">
            <div className="ea-h3">Pregúntale como lo haría tu IA</div>
            <form onSubmit={ask} className="ea-askform">
              <TextField
                size="lg"
                className="min-w-0 flex-1"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Por ejemplo: ¿qué base de datos usa?"
                aria-label="Pregúntale a tu memoria"
                prefix={<SearchIcon />}
                clearable
                onClear={() => setHits(null)}
              />
              <Button type="submit" size="lg" disabled={q.trim().length < 2}>Recordar</Button>
            </form>
            {!hits && (
              <div className="mt-3 flex flex-wrap gap-2">
                {ASKS.map((a) => <Button key={a} variant="secondary" size="sm" onClick={() => ask(undefined, a)}>{a}</Button>)}
              </div>
            )}

            {hits && (
              <div className="ea-answer">
                <div>
                  <div className="ea-kick mb-3">{hits.length ? `${hits.length} ${hits.length === 1 ? "recuerdo responde" : "recuerdos responden"}` : "Nada responde todavía"}</div>
                  {hits.map((h, i) => (
                    <button key={h.id} className="ea-hit" onClick={() => pick(h.id)}>
                      <span className="ea-hit__n">{String(i + 1).padStart(2, "0")}</span>
                      <span className="min-w-0">
                        <p>{h.text}</p>
                        <span className="mt-2 flex items-center gap-3">
                          <KindBadge kind={h.kind} />
                          <span className="ea-score w-24"><i style={{ width: `${Math.max(12, (h.score / top) * 100)}%` }} /></span>
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <div>
                  <div className="ea-kick mb-3">Así le llega a tu IA</div>
                  {call && (
                    <ToolCallCard
                      key={call.at}
                      name="recall"
                      icon={<LogoMark size={16} />}
                      status={call.ms ? "success" : "running"}
                      startedAt={call.at}
                      duration={call.ms}
                      summary={hits?.length ? `Devolvió ${hits.length} ${hits.length === 1 ? "recuerdo" : "recuerdos"} sobre “${asked}”` : `Nada sobre “${asked}” todavía`}
                      args={{ query: asked, limit: 5 }}
                      result={hits?.length ? hits.map((h) => ({ id: h.id, kind: h.kind, text: h.text })) : "No hay nada en la memoria sobre eso."}
                      defaultOpen
                      maxCodeHeight={320}
                    />
                  )}
                </div>
              </div>
            )}
          </section>

          <section className="mt-16">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="ea-h3">Todo lo que sabe</h2>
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
            </div>

            <Card className="ea-list mt-6">
              <form onSubmit={add} className="ea-list__add">
                <TextField
                  className="min-w-0 flex-1"
                  value={adding}
                  onChange={(e) => setAdding(e.target.value)}
                  placeholder="Escribe algo para que lo recuerde, por ejemplo: prefiere respuestas cortas"
                  aria-label="Nuevo recuerdo"
                />
                <Select
                  className="ea-list__kind"
                  aria-label="Tipo"
                  value={addKind}
                  onChange={(v) => setAddKind(v as Memory["kind"])}
                  options={KINDS.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
                />
                <Button type="submit" variant="secondary" disabled={adding.trim().length < 3}>Agregar</Button>
              </form>
              {shown.map((m) => (
                <button key={m.id} className="ea-row" onClick={() => pick(m.id)} aria-current={m.id === openId || undefined}>
                  <Source name={m.source} />
                  <span className="min-w-0">
                    <p>{m.text}</p>
                    <small>
                      {m.source} · {ago(m.updatedAt)}
                      {m.recalls ? ` · usado ${m.recalls} ${m.recalls === 1 ? "vez" : "veces"}` : ""}
                      {m.history.length ? ` · corregido ${m.history.length} ${m.history.length === 1 ? "vez" : "veces"}` : ""}
                    </small>
                  </span>
                  <KindBadge kind={m.kind} />
                </button>
              ))}
              <CardFooter>
                {shown.length === memories.length ? `${memories.length} recuerdos` : `${shown.length} de ${memories.length} recuerdos`}
                {stats?.corrected ? ` · ${stats.corrected} corregidos` : ""}
              </CardFooter>
            </Card>
          </section>
        </>
      )}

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
