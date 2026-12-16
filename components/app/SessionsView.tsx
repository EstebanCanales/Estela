"use client";

import Illo from "@/components/landing/Illo";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, ago, type Memory } from "./api";
import { KindBadge, Source, changed } from "./bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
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
  const welcome = useSearchParams().get("bienvenida");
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

      <Card as="section" className="mt-10">
      <form id="nueva-sesion" onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <TextField className="min-w-0 flex-1" label="Título" hint="Opcional." value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Por ejemplo: Planeando la beta" />
          <Select
            className="sm:w-48"
            label="De qué IA viene"
            value={source}
            onChange={(v) => setSource(v)}
            options={SOURCES.map((s) => ({ value: s, label: s, icon: <Source name={s === "Manual" ? "Escrito a mano" : s} size={18} /> }))}
          />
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
      </form>
      <CardFooter>
        <Button type="button" variant="ghost" size="sm" onClick={example}>
          {ex === 0 ? "Probar con un ejemplo" : ex === 1 ? "Ver el segundo ejemplo" : "Otro ejemplo"}
        </Button>
        <Button type="submit" form="nueva-sesion" style={{ marginInlineStart: "auto" }} loading={busy} disabled={text.trim().length < 10}>
          Guardar sesión
        </Button>
      </CardFooter>
      </Card>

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
                    <Badge tone={TONE[m.action]} dot>{ACTION[m.action]}</Badge>
                    <KindBadge kind={m.kind} />
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Button variant="secondary" className="mt-4" onClick={() => router.push("/app")}>Ver tu estela</Button>
        </section>
      )}

      <section className="mt-16">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="ea-h3">Guardadas</h2>
          {sessions && sessions.length > 0 && <span className="ea-kick">{sessions.length} {sessions.length === 1 ? "conversación" : "conversaciones"}</span>}
        </div>
        {sessions?.length === 0 && <EmptyState className="mt-5" title="Aún no hay sesiones" text="Pega una conversación arriba, o prueba con un ejemplo." />}
        <ul className="ea-cards mt-5">
          {sessions?.map((s) => (
            <Card key={s.id} as="li" interactive>
              <CardHeader
                icon={<Source name={s.source} size={28} />}
                title={<Link href={`/app/sesiones/${s.id}`}>{s.title}</Link>}
                description={`${s.source} · ${ago(s.createdAt)}`}
              />
              <CardContent>
                <p className="ea-card__text">{s.preview.replace(/^\s*[^:\n]{1,20}:\s*/gm, "").split("\n").slice(0, 2).join(" ")}</p>
              </CardContent>
              <CardFooter>
                <span className="ea-dots" aria-hidden="true">{Array.from({ length: Math.min(s.memoryIds.length, 12) }, (_, i) => <i key={i} />)}</span>
                <span style={{ marginInlineStart: "auto" }}>{s.memoryIds.length} {s.memoryIds.length === 1 ? "recuerdo" : "recuerdos"}</span>
              </CardFooter>
            </Card>
          ))}
        </ul>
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
