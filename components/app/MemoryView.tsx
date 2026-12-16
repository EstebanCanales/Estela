"use client";
import Illo from "@/components/landing/Illo";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Trail from "./Trail";
import { api, ago, KIND_LABEL, type Memory } from "./api";

type Hit = { id: string; text: string; kind: Memory["kind"]; source: string; score: number };
const KINDS = Object.keys(KIND_LABEL) as Memory["kind"][];

export default function MemoryView() {
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[] | null>(null);
  const [kind, setKind] = useState<Memory["kind"] | "todo">("todo");
  const [adding, setAdding] = useState("");
  const [addKind, setAddKind] = useState<Memory["kind"]>("dato");
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const load = () => api<{ memories: Memory[] }>("/api/v1/memories").then((r) => setMemories(r.memories)).catch((e) => setErr(e.message));
  useEffect(() => void load(), []);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return setHits(null);
    const r = await api<{ memories: Hit[] }>(`/api/v1/recall?q=${encodeURIComponent(q)}&limit=5`);
    setHits(r.memories);
    load();
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (adding.trim().length < 3) return;
    await api("/api/v1/memories", { method: "POST", json: { text: adding, kind: addKind, source: "Escrito a mano" } });
    setAdding("");
    load();
  }
  async function save() {
    if (!editing) return;
    await api(`/api/v1/memories/${editing.id}`, { method: "PATCH", json: { text: editing.text } });
    setEditing(null);
    load();
  }
  async function del(id: string) {
    await api(`/api/v1/memories/${id}`, { method: "DELETE" });
    setHits((h) => h && h.filter((x) => x.id !== id));
    load();
  }

  const hitSet = useMemo(() => new Set(hits?.map((h) => h.id) || []), [hits]);
  const shown = (memories || []).filter((m) => kind === "todo" || m.kind === kind);
  const top = hits?.[0]?.score || 1;

  return (
    <>
      <div className="ea-kick">Memoria</div>
      <h1 className="ea-h1 mt-3">
        Tu <em>estela.</em>
      </h1>
      <p className="ea-sub">
        {memories === null ? "Cargando…" : memories.length ? `${memories.length} recuerdos que tus IAs pueden consultar.` : "Todavía no hay recuerdos. Guarda tu primera sesión."}
      </p>
      {err && <p className="ea-err mt-4">{err}</p>}

      {memories && memories.length > 0 && <Trail memories={memories} hits={hitSet} />}

      {memories && memories.length === 0 && (
        <div className="ea-glass ea-empty mt-10">
          <Illo name="memory-grid" base="/illos/" label="Una cuadrícula esperando sus primeros recuerdos" className="ea-illo-empty" />
          <p>Pega una conversación con cualquier IA y Estela saca lo que vale la pena recordar.</p>
          <Link href="/app/sesiones" className="gx-chrome mt-6 inline-flex">Guardar una sesión</Link>
        </div>
      )}

      {memories && memories.length > 0 && (
        <>
          <form onSubmit={ask} className="ea-glass flex items-center gap-3 p-2 pl-5">
            <input className="ea-input !bg-transparent !p-0 !shadow-none" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Pregúntale a tu memoria, como lo haría tu IA" aria-label="Buscar en tu memoria" />
            {hits && (
              <button type="button" className="ea-btn ea-btn--quiet" onClick={() => { setQ(""); setHits(null); }}>
                Limpiar
              </button>
            )}
            <button className="ea-btn">Recordar</button>
          </form>

          {hits && (
            <section className="mt-6">
              <div className="ea-kick mb-3">Lo que tu IA recibiría</div>
              {hits.length === 0 && <p className="text-[var(--dim)]">Nada en tu memoria responde a eso todavía.</p>}
              {hits.map((h) => (
                <div key={h.id} className="ea-mem">
                  <div>
                    <p>{h.text}</p>
                    <div className="mt-3 flex items-center gap-3">
                      <span className={`ea-tag ea-tag--${h.kind}`}><b />{KIND_LABEL[h.kind]}</span>
                      <div className="ea-score w-28"><i style={{ width: `${Math.max(12, (h.score / top) * 100)}%` }} /></div>
                      <small>{h.score}</small>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}

          <section className="mt-14">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="ea-h3">Todo lo que sabe</h2>
              <div className="flex flex-wrap gap-2">
                <button className="ea-chip" aria-pressed={kind === "todo"} onClick={() => setKind("todo")}>Todo</button>
                {KINDS.map((k) => (
                  <button key={k} className="ea-chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>
                ))}
              </div>
            </div>

            <form onSubmit={add} className="mt-6 flex flex-col gap-2 sm:flex-row">
              <input className="ea-input" value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="Agrega algo a mano, por ejemplo: Prefiere respuestas cortas" />
              <select className="ea-select sm:!w-44" value={addKind} onChange={(e) => setAddKind(e.target.value as Memory["kind"])} aria-label="Tipo">
                {KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
              </select>
              <button className="ea-btn">Agregar</button>
            </form>

            <div className="mt-6">
              {shown.map((m) => (
                <article key={m.id} className="ea-mem">
                  <div>
                    {editing?.id === m.id ? (
                      <div className="flex gap-2">
                        <input className="ea-input" value={editing.text} onChange={(e) => setEditing({ id: m.id, text: e.target.value })} autoFocus onKeyDown={(e) => e.key === "Enter" && save()} />
                        <button className="ea-btn" onClick={save}>Guardar</button>
                      </div>
                    ) : (
                      <p>{m.text}</p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <span className={`ea-tag ea-tag--${m.kind}`}><b />{KIND_LABEL[m.kind]}</span>
                      <small>{m.source} · {ago(m.updatedAt)}{m.recalls ? ` · consultado ${m.recalls} ${m.recalls === 1 ? "vez" : "veces"}` : ""}</small>
                      {m.history.length > 0 && (
                        <button className="text-[12.5px] text-[var(--slate-hi)]" onClick={() => setOpen(open === m.id ? null : m.id)}>
                          {open === m.id ? "Ocultar cambios" : `Corregido ${m.history.length} ${m.history.length === 1 ? "vez" : "veces"}`}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="ea-mem__acts">
                    <button className="ea-btn ea-btn--quiet" onClick={() => setEditing({ id: m.id, text: m.text })}>Corregir</button>
                    <button className="ea-btn ea-btn--quiet ea-btn--danger" onClick={() => del(m.id)}>Olvidar</button>
                  </div>
                  {open === m.id && (
                    <div className="ea-hist">
                      {m.history.map((h, i) => (
                        <div key={i} className="py-1"><s>{h.text}</s> · {h.source}, {ago(h.at)}</div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
