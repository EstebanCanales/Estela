"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import MemoryDrawer from "./MemoryDrawer";
import { api, ago, errMsg, plural, KIND_LABEL, type Memory } from "./api";
import { Count, KindBadge, PageHead, Source, changed, useStats } from "./bits";
import { IcPlus, IcSearch } from "./icons";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { ToolCallCard } from "@/components/ui/tool-call-card";
import { LogoMark } from "@/components/landing/Logo";

type Hit = { id: string; text: string; kind: Memory["kind"]; source: string; score: number };
const KINDS = Object.keys(KIND_LABEL) as Memory["kind"][];
const ASKS = ["¿Qué base de datos usa?", "¿Cómo le gustan las respuestas?", "¿Quién hace el diseño?"];
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

function Inner() {
  const params = useSearchParams();
  const router = useRouter();
  const stats = useStats();
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [filter, setFilter] = useState("");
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

  const pick = useCallback((id: string | null) => router.replace(id ? `/app/memoria?m=${id}` : "/app/memoria", { scroll: false }), [router]);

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
  function clearAsk() {
    setQ("");
    setHits(null);
    setCall(null);
    setAskErr("");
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

  const score = useMemo(() => new Map(hits?.map((h) => [h.id, h.score]) || []), [hits]);
  const top = hits?.[0]?.score || 1;
  const all = memories || [];
  // Con una pregunta hecha, la tabla muestra lo que respondió, en su orden.
  const base = hits ? hits.map((h) => all.find((m) => m.id === h.id)).filter((m): m is Memory => !!m) : all;
  const f = fold(filter.trim());
  const shown = base.filter((m) => (kind === "todo" || m.kind === kind) && (!f || fold(`${m.text} ${m.source}`).includes(f)));
  const open = memories?.find((m) => m.id === openId) || null;

  const kindOpts = [
    { value: "todo", label: `Todos los tipos · ${all.length}` },
    ...KINDS.filter((k) => all.some((m) => m.kind === k)).map((k) => ({ value: k, label: `${KIND_LABEL[k]} · ${all.filter((m) => m.kind === k).length}` })),
  ];

  return (
    <div className="ea-page ea-memv">
      <PageHead
        title="Memoria"
        desc="Todo lo que tus IAs saben de ti."
        actions={
          stats && (
            <dl className="ea-stats">
              <div><dt>Recuerdos</dt><dd><Count to={stats.memories} />{week ? <small>+{week} esta semana</small> : null}</dd></div>
              <div><dt>Sesiones</dt><dd><Count to={stats.sessions} /></dd></div>
              <div><dt>Consultas</dt><dd><Count to={stats.recalls} /></dd></div>
              <div><dt>IAs</dt><dd><Count to={stats.connected} /></dd></div>
            </dl>
          )
        }
      />
      {err && <p className="ea-err ea-err--bar" role="alert">{err}</p>}

      {memories && memories.length > 0 && (
        <>
          <div className="ea-bar">
            <TextField
              className="ea-bar__search"
              size="sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filtrar recuerdos"
              aria-label="Filtrar recuerdos"
              prefix={<IcSearch size={14} />}
              clearable
              onClear={() => setFilter("")}
            />
            <Select className="ea-bar__kind" size="sm" aria-label="Tipo de recuerdo" value={kind} onChange={(v) => setKind(v as Memory["kind"] | "todo")} options={kindOpts} />
            <span className="ea-bar__sp" />
            <Button variant="secondary" size="sm" onClick={() => router.push("/app/sesiones?nueva=1")}>Guardar sesión</Button>
            <Button size="sm" icon={<IcPlus size={14} />} onClick={() => setAddOpen(true)}>Nuevo recuerdo</Button>
          </div>

          <form className="ea-ask" onSubmit={ask} aria-label="Pregúntale a tu memoria">
            <label className="ea-ask__lbl" htmlFor="ea-ask-q">recall</label>
            <input
              id="ea-ask-q"
              className="ea-ask__in"
              value={q}
              onChange={(e) => { setQ(e.target.value); if (!e.target.value) clearAsk(); }}
              placeholder="Pregúntale como lo haría tu IA"
              autoComplete="off"
            />
            {!hits && !call && (
              <span className="ea-ask__try">
                {ASKS.map((a) => (
                  <button key={a} type="button" onClick={() => ask(undefined, a)}>{a}</button>
                ))}
              </span>
            )}
            {(hits || call) && <button type="button" className="ea-ask__x" onClick={clearAsk}>Ver todo</button>}
            <Button type="submit" size="sm" variant="secondary" disabled={q.trim().length < 2} loading={!!call && !call.ms}>Recordar</Button>
          </form>
          {askErr && <p className="ea-err ea-err--bar" role="alert">{askErr}</p>}
          {call && hits && (
            <div className="ea-ask__call">
              <ToolCallCard
                key={call.at}
                name="recall"
                icon={<LogoMark size={12} />}
                status={call.ms ? "success" : "running"}
                startedAt={call.at}
                duration={call.ms}
                summary={hits.length ? `${plural(hits.length, "recuerdo", "recuerdos")} · así le llega a tu IA` : "nada todavía · así le llega a tu IA"}
                args={{ query: asked, limit: 5 }}
                result={hits.length ? hits.map((h) => ({ id: h.id, kind: h.kind, text: h.text })) : "No hay nada en la memoria sobre eso."}
                maxCodeHeight={160}
              />
            </div>
          )}

          <div className="ea-body">
            <table className="ea-table">
              <thead>
                <tr>
                  <th>Recuerdo</th>
                  <th className="ea-col-kind">Tipo</th>
                  <th className="ea-col-src hide-sm">Origen</th>
                  <th className="ea-col-when hide-sm">Actualizado</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((m, i) => (
                  <tr key={m.id} onClick={() => pick(m.id)} aria-current={m.id === openId || undefined} className={hits ? "is-hit" : undefined}>
                    <td className="is-main">
                      <span className="ea-cell">
                        {hits && (
                          <span className="ea-rank" title={`Relevancia ${Math.round(((score.get(m.id) || 0) / top) * 100)}%`}>
                            {String(i + 1).padStart(2, "0")}
                            <i style={{ width: `${Math.max(12, ((score.get(m.id) || 0) / top) * 100)}%` }} />
                          </span>
                        )}
                        <button type="button" className="ea-clip" title={m.text} onClick={(e) => { e.stopPropagation(); pick(m.id); }}>{m.text}</button>
                      </span>
                    </td>
                    <td className="ea-col-kind"><KindBadge kind={m.kind} /></td>
                    <td className="ea-col-src hide-sm"><span className="ea-src-cell"><Source name={m.source} size={16} />{m.source}</span></td>
                    <td className="ea-col-when when hide-sm">{ago(m.updatedAt)}{m.history.length ? " · corregido" : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && (
              <p className="ea-none">{hits && hits.length === 0 ? "Nada en tu memoria responde a eso todavía." : "Ningún recuerdo coincide con el filtro."}</p>
            )}
          </div>
          <footer className="ea-foot">
            <span>{shown.length === all.length ? plural(all.length, "recuerdo", "recuerdos") : `${shown.length} de ${plural(all.length, "recuerdo", "recuerdos")}`}</span>
            {stats?.corrected ? <span>{stats.corrected} {stats.corrected === 1 ? "corregido" : "corregidos"} a mano o por una sesión nueva</span> : null}
          </footer>
        </>
      )}

      {memories && memories.length === 0 && (
        <div className="ea-body ea-body--empty">
          <EmptyState
            title="Tu memoria empieza con una conversación"
            text="Pega una conversación con cualquier IA y Estela saca lo que vale la pena recordar."
            action={
              <span className="flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => router.push("/app/sesiones?nueva=1")}>Guardar una sesión</Button>
                <Button size="sm" variant="secondary" onClick={() => setAddOpen(true)}>Escribir un recuerdo</Button>
              </span>
            }
          />
        </div>
      )}

      <Dialog
        open={addOpen}
        onOpenChange={(o) => { setAddOpen(o); if (!o) setAddErr(""); }}
        title="Nuevo recuerdo"
        description="Escríbelo como se lo dirías a tu IA."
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
