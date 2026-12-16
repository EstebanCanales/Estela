"use client";

import Illo from "@/components/landing/Illo";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, ago, KIND_LABEL, type Memory } from "./api";
import { Source, changed } from "./bits";
import { EXAMPLES } from "./examples";
import { TextArea } from "@/components/ui/text-area";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { ChangeSummary } from "@/components/ui/change-summary";
import { EmptyState } from "@/components/ui/empty-state";

type Sess = { id: string; title: string; source: string; createdAt: string; memoryIds: string[]; preview: string };
type Result = {
  extractedBy: "claude" | "reglas";
  session: { title: string };
  memories: { id: string; text: string; kind: Memory["kind"]; action: "nuevo" | "corregido" | "repetido"; previous?: string }[];
};
const SOURCES = ["Claude", "ChatGPT", "Cursor", "Gemini", "Copilot", "Manual"];
const ACTION: Record<Result["memories"][number]["action"], string> = { nuevo: "Nuevo", corregido: "Corregido", repetido: "Ya lo sabía" };

function Inner() {
  const welcome = useSearchParams().get("bienvenida");
  const [sessions, setSessions] = useState<Sess[] | null>(null);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("Claude");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [ex, setEx] = useState(0);

  const load = () => api<{ sessions: Sess[] }>("/api/v1/sessions").then((r) => setSessions(r.sessions));
  useEffect(() => void load(), []);

  function example() {
    const e = EXAMPLES[ex % EXAMPLES.length];
    setText(e.text);
    setTitle(e.title);
    setSource(e.source);
    setEx(ex + 1);
  }
  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    if (busy || text.trim().length < 10) return;
    setBusy(true);
    setResult(null);
    setRun((n) => n + 1);
    setErr("");
    try {
      setResult(await api<Result>("/api/v1/sessions", { method: "POST", json: { text, title, source } }));
      setText("");
      setTitle("");
      load();
      changed();
    } catch (e: any) {
      setErr(e.message);
    }
    setBusy(false);
  }

  return (
    <>
      <div className="ea-hero">
        <div>
        <div className="ea-kick">Sesiones</div>
        <h1 className="ea-h1 mt-3">
          Cada conversación <em>deja algo.</em>
        </h1>
        <p className="ea-sub">
          {welcome ? "Bienvenido. Empieza pegando una conversación, o prueba con un ejemplo." : "Pega una conversación con cualquier IA. Estela guarda lo que importa de ti y deja pasar el resto."}
        </p>
        </div>
        <Illo name="uploads" base="/illos/" label="La sesión entra en partes y se guarda completa" className="ea-hero__illo" />
      </div>

      <form onSubmit={submit} className="ea-glass mt-10 flex flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input className="ea-input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título (opcional)" />
          <select className="ea-select sm:!w-44" value={source} onChange={(e) => setSource(e.target.value)} aria-label="De qué IA viene">
            {SOURCES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <TextArea
          label="La conversación"
          hint="Una línea por mensaje, con quién habla al inicio. Ctrl o ⌘ + Enter para guardar."
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={"Usuario: Prefiero respuestas cortas…\nClaude: Entendido…"}
          minRows={7}
          maxRows={16}
          expandable
          expandedRows={28}
          onSubmitShortcut={() => submit()}
          required
        />
        {err && <p className="ea-err">{err}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="ea-btn ea-btn--quiet" onClick={example}>
            {ex === 0 ? "Probar con un ejemplo" : ex === 1 ? "Ver el segundo ejemplo" : "Otro ejemplo"}
          </button>
          <button className="gx-chrome" disabled={busy || text.trim().length < 10}>
            {busy ? "Leyendo…" : "Guardar sesión"}
          </button>
        </div>
      </form>

      {run > 0 && (
        <div className="mt-6">
          <ThinkingLoader
            key={run}
            phases={["Leyendo la sesión", "Buscando lo que importa", "Comparando con lo que ya sabe"]}
            interval={700}
            done={!busy}
            doneLabel={(t) => (err ? "No se pudo leer" : `Leída en ${t}s`)}
          />
        </div>
      )}

      {result && (
        <section className="mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="ea-h3">
              {(() => {
                const n = result.memories.filter((m) => m.action !== "repetido").length;
                if (!result.memories.length) return `“${result.session.title}” no tenía nada que recordar`;
                if (!n) return `Estela ya sabía todo lo de “${result.session.title}”`;
                return `De “${result.session.title}” Estela guardó ${n} ${n === 1 ? "recuerdo" : "recuerdos"}`;
              })()}
            </h2>
          </div>
          {result.memories.length > 0 && (() => {
            const c = (a: string) => result.memories.filter((m) => m.action === a).length;
            const n = c("nuevo"), fix = c("corregido"), old = c("repetido");
            return (
              <ChangeSummary
                className="mt-4"
                title="Lo que cambió en tu memoria"
                period={result.extractedBy === "claude" ? "Con Claude" : "Con reglas locales"}
                changes={[
                  { label: "Nuevos", change: n ? `${n} ${n === 1 ? "recuerdo" : "recuerdos"} que no tenía` : "Nada nuevo", tone: n ? "good" : "neutral" },
                  { label: "Corregidos", change: fix ? `${fix} ${fix === 1 ? "recuerdo cambió" : "recuerdos cambiaron"}, el viejo queda en su historial` : "Nada cambió", tone: "neutral", direction: "up" },
                  { label: "Ya lo sabía", change: old ? `${old} sin duplicar` : "Nada repetido", tone: "neutral" },
                ]}
              />
            );
          })()}
          {result.memories.length === 0 && <EmptyState className="mt-4" title="Nada duradero en esa conversación" text="Estela solo guarda datos, preferencias, decisiones, proyectos y personas." />}
          <div className="mt-4">
            {result.memories.map((m) => (
              <Link key={m.id + m.action} href={`/app?m=${m.id}`} className="ea-mem">
                <div>
                  <p>{m.text}</p>
                  {m.previous && <p className="!mt-1 !text-[14px] !text-[var(--dim)]">Antes: <s>{m.previous}</s></p>}
                  <div className="mt-3 flex gap-2">
                    <span className={`ea-tag ea-tag--${m.action}`}><b />{ACTION[m.action]}</span>
                    <span className={`ea-tag ea-tag--${m.kind}`}><b />{KIND_LABEL[m.kind]}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Link href="/app" className="ea-btn mt-4">Ver tu estela</Link>
        </section>
      )}

      <section className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="ea-h3">Guardadas</h2>
          {sessions && sessions.length > 0 && <span className="ea-kick">{sessions.length} {sessions.length === 1 ? "conversación" : "conversaciones"}</span>}
        </div>
        {sessions?.length === 0 && <EmptyState className="mt-5" title="Aún no hay sesiones" text="Pega una conversación arriba, o prueba con un ejemplo." />}
        <div className="ea-cards mt-5">
          {sessions?.map((s) => (
            <Link key={s.id} href={`/app/sesiones/${s.id}`} className="ea-card ea-glass">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2.5 text-[13px] text-[var(--mute)]"><Source name={s.source} size={26} />{s.source}</span>
                <small className="text-[12.5px] text-[var(--dim)]">{ago(s.createdAt)}</small>
              </div>
              <h3>{s.title}</h3>
              <p>{s.preview.replace(/^\s*[^:\n]{1,20}:\s*/gm, "").split("\n").slice(0, 2).join(" ")}</p>
              <div className="ea-card__foot">
                <span className="ea-dots" aria-hidden="true">{Array.from({ length: Math.min(s.memoryIds.length, 12) }, (_, i) => <i key={i} />)}</span>
                <span>{s.memoryIds.length} {s.memoryIds.length === 1 ? "recuerdo" : "recuerdos"}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

export default function SessionsView() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
