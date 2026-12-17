"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, ago, errMsg, plural, userPreview, KIND_LABEL, type Memory } from "./api";
import { PageHead, Source, changed } from "./bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Select } from "@/components/ui/select";
import { TextField } from "@/components/ui/text-field";
import { EXAMPLES } from "./examples";
import { TextArea } from "@/components/ui/text-area";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { IcPlus } from "./icons";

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
  // ?nueva=1 abre el diálogo también si ya estabas aquí (desde el buscador, por ejemplo).
  const nueva = params.get("nueva");
  const [seenNueva, setSeenNueva] = useState(nueva);
  if (nueva !== seenNueva) {
    setSeenNueva(nueva);
    if (nueva) setOpen(true);
  }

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
  // Mientras lee no se cierra: la sesión se está guardando.
  function close() {
    if (busy) return;
    setOpen(false);
    setResult(null);
    setErr("");
  }
  // Mientras lee y después de guardar, el resultado ocupa el lugar del formulario.
  const reading = busy || !!result;

  const composer = (
    <form id="nueva-sesion" onSubmit={submit} className="sv-form">
      <div className="sv-form__row">
        <TextField className="min-w-0 flex-1" label="Título" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Opcional, por ejemplo: Planeando la beta" />
        <Select
          className="sv-form__src"
          label="De qué IA viene"
          value={source}
          onChange={(v) => setSource(v)}
          options={SOURCES.map((s) => ({ value: s, label: s, icon: <Source name={s === "Manual" ? "Escrito a mano" : s} size={16} /> }))}
        />
      </div>
      <TextArea
        className="sv-form__text"
        label="La conversación"
        hint="Una línea por mensaje, con quién habla al inicio. Ctrl o ⌘ + Enter para guardar."
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={"Usuario: Prefiero respuestas cortas…\nClaude: Entendido…"}
        minRows={8}
        maxRows={14}
        onSubmitShortcut={() => submit()}
        required
      />
      {err && <p className="ea-err" role="alert">{err}</p>}
    </form>
  );

  const outcome = (
    <div className="sv-result" aria-live="polite">
      <ThinkingLoader
        key={run}
        phases={["Leyendo la sesión", "Buscando lo que importa", "Comparando con lo que ya sabe"]}
        interval={700}
        done={!busy}
        doneLabel={(t) => (err ? "No se pudo leer" : `Leída en ${t}s`)}
        size="sm"
        variant="plain"
      />
      {result && (
        <>
          <h3 className="sv-result__title">
            {(() => {
              const n = result.memories.filter((m) => m.action !== "repetido").length;
              if (!result.memories.length) return `“${result.session.title}” no tenía nada que recordar`;
              if (!n) return `Estela ya sabía todo lo de “${result.session.title}”`;
              return `De “${result.session.title}” Estela guardó ${plural(n, "recuerdo", "recuerdos")}`;
            })()}
          </h3>
          {result.memories.length > 0 && (() => {
            const c = (a: string) => result.memories.filter((m) => m.action === a).length;
            const n = c("nuevo"), fix = c("corregido"), old = c("repetido");
            return (
              <dl className="ea-stats sv-sum" aria-label="Lo que cambió en tu memoria">
                <div><dt>Nuevos</dt><dd>{n}</dd></div>
                <div><dt>Corregidos</dt><dd>{fix}{fix > 0 && <small className="sv-sum__note">el viejo queda en su historial</small>}</dd></div>
                <div><dt>Ya lo sabía</dt><dd>{old}</dd></div>
                <div className="sv-sum__by">{result.extractedBy === "claude" ? "Con Claude" : "Con reglas locales"}</div>
              </dl>
            );
          })()}
          {result.memories.length === 0 && <EmptyState bare className="sv-empty" title="Nada duradero en esa conversación" text="Estela solo guarda datos, preferencias, decisiones, proyectos y personas." />}
          {result.memories.length > 0 && (
            <ul className="sv-rows">
              {result.memories.map((m) => (
                <li key={m.id + m.action}>
                  <Link href={`/app/memoria?m=${m.id}`} className="sv-row">
                    <span className="sv-row__text">
                      {m.text}
                      {m.previous && <span className="sv-row__was">Antes: <s>{m.previous}</s></span>}
                    </span>
                    <span className="sv-row__meta">
                      <span className="ea-kind"><i className={`ea-dot ea-dot--${m.kind}`} />{KIND_LABEL[m.kind]}</span>
                      <Badge tone={TONE[m.action]}>{ACTION[m.action]}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="ea-page">
      <PageHead
        title="Sesiones"
        desc={welcome ? "Bienvenido. Pega una conversación o prueba con un ejemplo." : "Pega una conversación con cualquier IA. Estela guarda lo que importa."}
        actions={<Button size="sm" icon={<IcPlus size={14} />} onClick={() => setOpen(true)}>Nueva sesión</Button>}
      />
      {loadErr && <p className="ea-err ea-err--bar" role="alert">{loadErr}</p>}

      <div className="ea-body">
        {sessions?.length === 0 && (
          <div className="ea-body--empty">
            <EmptyState title="Aún no hay sesiones" text="Pega una conversación o prueba con un ejemplo." action={<Button size="sm" onClick={() => setOpen(true)}>Nueva sesión</Button>} />
          </div>
        )}
        {!!sessions?.length && (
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
                      <Link href={`/app/sesiones/${x.id}`} className="sv-cell__title" onClick={(e) => e.stopPropagation()}>{x.title}</Link>
                      <span className="sv-cell__pre">{userPreview(x.preview)}{x.preview.length >= 160 ? "…" : ""}</span>
                    </span>
                  </td>
                  <td className="sv-col-ia hide-sm"><span className="ea-src-cell"><Source name={x.source} size={16} />{x.source}</span></td>
                  <td className={`num ${x.memoryIds.length ? "sv-n" : ""}`}>{x.memoryIds.length}</td>
                  <td className="sv-col-when when hide-sm">{ago(x.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {!!sessions?.length && (
        <footer className="ea-foot">
          <span>{plural(sessions.length, "sesión", "sesiones")}</span>
          <span>{plural(sessions.reduce((a, x) => a + x.memoryIds.length, 0), "recuerdo salió", "recuerdos salieron")} de ellas</span>
        </footer>
      )}

      <Dialog
        open={open}
        onOpenChange={(o) => (o ? setOpen(true) : close())}
        title="Nueva sesión"
        description={reading ? undefined : "Estela guarda lo que vale la pena y deja pasar el resto."}
        width={640}
        closeLabel="Cerrar"
        closeOnBackdrop={!busy}
        className="sv-dlg"
        footer={
          reading ? (
            !busy && (
              <>
                <Button type="button" variant="ghost" size="sm" className="ea-push-start" onClick={() => setResult(null)}>Pegar otra sesión</Button>
                {result && <Button size="sm" onClick={() => router.push("/app/memoria")}>Ver tu memoria</Button>}
              </>
            )
          ) : (
            <>
              <Button type="button" variant="ghost" size="sm" className="ea-push-start" onClick={example}>
                {ex === 0 ? "Probar con un ejemplo" : ex === 1 ? "Ver el segundo ejemplo" : "Otro ejemplo"}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={close}>Cancelar</Button>
              <Button type="submit" form="nueva-sesion" size="sm" loading={busy} disabled={text.trim().length < 10}>Guardar sesión</Button>
            </>
          )
        }
      >
        {reading ? outcome : composer}
      </Dialog>
    </div>
  );
}

export default function SessionsView() {
  return (
    <Suspense>
      <Inner />
    </Suspense>
  );
}
