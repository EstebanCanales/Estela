"use client";

import "./v16-sessions.css";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, ago, errMsg, plural, userPreview, KIND_LABEL, type Memory } from "./api";
import { PageHead, Source, changed } from "./bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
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
const TONE = { nuevo: "success", corregido: "info", repetido: "neutral" } as const;
const ACTION: Record<Result["memories"][number]["action"], string> = { nuevo: "Nuevo", corregido: "Corregido", repetido: "Ya lo sabía" };

function Inner() {
  const params = useSearchParams();
  const welcome = params.get("bienvenida");
  const router = useRouter();
  const [sessions, setSessions] = useState<Sess[] | null>(null);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("Claude");
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [ex, setEx] = useState(0);
  const [open, setOpen] = useState(() => !!(params.get("nueva") || welcome));

  const [loadErr, setLoadErr] = useState("");
  const load = () =>
    api<{ sessions: Sess[] }>("/api/v1/sessions")
      .then((r) => { setSessions(r.sessions); setLoadErr(""); if (!r.sessions.length) setOpen(true); })
      .catch((e) => setLoadErr(errMsg(e)));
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
    } catch (e) {
      setErr(errMsg(e));
    }
    setBusy(false);
  }
  function close() {
    setOpen(false);
    setResult(null);
  }
  // Mientras lee y después de guardar, el resultado ocupa el lugar del formulario.
  const reading = busy || !!result;

  const composer = (
    <section className="sv-pane sv-compose" aria-label="Nueva sesión">
      <header className="sv-pane__head">
        <h2>Nueva sesión</h2>
        <button type="button" className="sv-x" onClick={close}>Cerrar</button>
      </header>
      <form id="nueva-sesion" onSubmit={submit} className="sv-form">
        <div className="sv-form__row">
          <TextField className="min-w-0 flex-1" label="Título" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Opcional, por ejemplo: Planeando la beta" />
          <Select
            className="sv-form__src"
            label="De qué IA viene"
            value={source}
            onChange={(v) => setSource(v)}
            options={SOURCES.map((s) => ({ value: s, label: s, icon: <Source name={s === "Manual" ? "Escrito a mano" : s} size={18} /> }))}
          />
        </div>
        <TextArea
          className="sv-form__text"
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
      </form>
      <footer className="sv-pane__foot">
        <Button type="button" variant="ghost" size="sm" onClick={example}>
          {ex === 0 ? "Probar con un ejemplo" : ex === 1 ? "Ver el segundo ejemplo" : "Otro ejemplo"}
        </Button>
        <Button type="submit" form="nueva-sesion" size="sm" style={{ marginInlineStart: "auto" }} loading={busy} disabled={text.trim().length < 10}>
          Guardar sesión
        </Button>
      </footer>
    </section>
  );

  const outcome = (
    <section className="sv-pane sv-result" aria-label="Lo que Estela guardó" aria-live="polite">
      <header className="sv-pane__head">
        <ThinkingLoader
          key={run}
          phases={["Leyendo la sesión", "Buscando lo que importa", "Comparando con lo que ya sabe"]}
          interval={700}
          done={!busy}
          doneLabel={(t) => (err ? "No se pudo leer" : `Leída en ${t}s`)}
          size="sm"
          variant="plain"
        />
        <button type="button" className="sv-x" onClick={close}>Cerrar</button>
      </header>
      {result && (
        <div className="sv-result__body ea-scroll">
          <h2 className="sv-result__title">
            {(() => {
              const n = result.memories.filter((m) => m.action !== "repetido").length;
              if (!result.memories.length) return `“${result.session.title}” no tenía nada que recordar`;
              if (!n) return `Estela ya sabía todo lo de “${result.session.title}”`;
              return `De “${result.session.title}” Estela guardó ${plural(n, "recuerdo", "recuerdos")}`;
            })()}
          </h2>
          {result.memories.length > 0 && (() => {
            const c = (a: string) => result.memories.filter((m) => m.action === a).length;
            const n = c("nuevo"), fix = c("corregido"), old = c("repetido");
            return (
              <ChangeSummary
                className="sv-cs"
                title="Lo que cambió en tu memoria"
                period={result.extractedBy === "claude" ? "Con Claude" : "Con reglas locales"}
                changes={[
                  { label: "Nuevos", change: n ? `${plural(n, "recuerdo", "recuerdos")} que no tenía` : "Nada nuevo", tone: n ? "good" : "neutral" },
                  { label: "Corregidos", change: fix ? `${fix} ${fix === 1 ? "recuerdo cambió" : "recuerdos cambiaron"}, el viejo queda en su historial` : "Nada cambió", tone: "neutral", direction: "up" },
                  { label: "Ya lo sabía", change: old ? `${old} sin duplicar` : "Nada repetido", tone: "neutral" },
                ]}
              />
            );
          })()}
          {result.memories.length === 0 && <EmptyState bare className="sv-empty" title="Nada duradero en esa conversación" text="Estela solo guarda datos, preferencias, decisiones, proyectos y personas." />}
          {result.memories.length > 0 && (
            <ul className="sv-rows">
              {result.memories.map((m) => (
                <li key={m.id + m.action}>
                  <Link href={`/app?m=${m.id}`} className="sv-row">
                    <span className="sv-row__text">
                      {m.text}
                      {m.previous && <span className="sv-row__was">Antes: <s>{m.previous}</s></span>}
                    </span>
                    <span className="sv-row__meta">
                      <span className="sv-kind"><i className={`ea-dot ea-dot--${m.kind}`} />{KIND_LABEL[m.kind]}</span>
                      <Badge tone={TONE[m.action]}>{ACTION[m.action]}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!busy && (
        <footer className="sv-pane__foot">
          <Button type="button" variant="ghost" size="sm" onClick={() => setResult(null)}>Pegar otra sesión</Button>
          {result && <Button size="sm" variant="secondary" style={{ marginInlineStart: "auto" }} onClick={() => router.push("/app")}>Ver tu estela</Button>}
        </footer>
      )}
    </section>
  );

  return (
    <>
      <PageHead
        title="Sesiones"
        desc={welcome ? "Bienvenido. Empieza pegando una conversación, o prueba con un ejemplo." : "Pega una conversación con cualquier IA. Estela guarda lo que importa de ti y deja pasar el resto."}
        actions={!open && <Button size="sm" onClick={() => setOpen(true)}>Nueva sesión</Button>}
      />
      <div className={`sv ea-fill ${open ? "is-open" : ""}`}>
        {open && (reading ? outcome : composer)}

        <section className="sv-pane sv-saved" aria-label="Sesiones guardadas">
          <header className="sv-pane__head">
            <h2>Guardadas</h2>
            {!!sessions?.length && <span className="sv-count">{sessions.length}</span>}
          </header>
          {loadErr && <p className="ea-err sv-err" role="alert">{loadErr}</p>}
          {sessions?.length === 0 && <EmptyState bare className="sv-empty" title="Aún no hay sesiones" text="Pega una conversación o prueba con un ejemplo." />}
          {!!sessions?.length && (
            <div className="sv-table ea-scroll">
              <table className="ea-table">
                <thead>
                  <tr>
                    <th>Sesión</th>
                    <th className="sv-col-ia hide-sm">IA</th>
                    <th className="num">Recuerdos</th>
                    <th className="sv-col-when hide-sm">Guardada</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((x) => (
                    <tr key={x.id} onClick={() => router.push(`/app/sesiones/${x.id}`)}>
                      <td className="is-main">
                        <span className="sv-cell">
                          <Source name={x.source} size={18} />
                          <span className="min-w-0">
                            <Link href={`/app/sesiones/${x.id}`} className="sv-cell__title" onClick={(e) => e.stopPropagation()}>{x.title}</Link>
                            <span className="ea-table__clip sv-cell__pre">{userPreview(x.preview)}</span>
                          </span>
                        </span>
                      </td>
                      <td className="sv-col-ia hide-sm">{x.source}</td>
                      <td className={`num ${x.memoryIds.length ? "sv-n" : ""}`}>{x.memoryIds.length}</td>
                      <td className="sv-col-when when hide-sm">{ago(x.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!!sessions?.length && (
            <footer className="ea-tfoot sv-foot">
              <span>{plural(sessions.length, "sesión", "sesiones")}</span>
              <span>{plural(sessions.reduce((a, x) => a + x.memoryIds.length, 0), "recuerdo salió", "recuerdos salieron")} de ellas</span>
            </footer>
          )}
        </section>
      </div>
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
