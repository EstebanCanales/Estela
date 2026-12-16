"use client";
import "./v16-pages.css";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, ago } from "./api";
import { PageHead, Source, changed } from "./bits";
import { CodeBlock } from "@/components/ui/code-block";
import { Button } from "@/components/ui/button";
import { AlertDialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { SegmentedControl } from "@/components/ui/segmented-control";

type Key = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt?: string };

function Code({ children, language, filename }: { children: string; language: string; filename?: string }) {
  return <CodeBlock className={`ea-code ea-code--${language}`} code={children} language={language} filename={filename} wrap />;
}

const SETUPS = [
  { value: "mcp", label: "Claude Desktop o Cursor", tag: "MCP" },
  { value: "api", label: "Tu propio agente", tag: "API" },
] as const;

export default function ConnectView({ base, mcpPath }: { base: string; mcpPath: string }) {
  const [keys, setKeys] = useState<Key[]>([]);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
  const [setup, setSetup] = useState<(typeof SETUPS)[number]["value"]>("mcp");
  const load = () => api<{ keys: Key[] }>("/api/v1/keys").then((r) => setKeys(r.keys));
  useEffect(() => void load(), []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const r = await api<{ token: string }>("/api/v1/keys", { method: "POST", json: { name: name || "Mi llave" } });
    setFresh(r.token);
    setName("");
    load();
    changed();
  }
  async function revoke(id: string) {
    await api(`/api/v1/keys/${id}`, { method: "DELETE" });
    load();
    changed();
  }

  const key = fresh || "est_tu_llave";
  const mcp = JSON.stringify(
    { mcpServers: { estela: { command: "node", args: [mcpPath], env: { ESTELA_URL: base, ESTELA_KEY: key } } } },
    null,
    2
  );

  return (
    <>
      <PageHead title="Conectar" desc="Crea una llave por cada IA y pega la configuración. Desde ahí guardan y recuerdan solas." />

      <div className="ea-fill ea-cx">
        <section className="ea-panel ea-cx__keys">
          <header className="ea-cx__head">
            <h2>Llaves</h2>
            <span className="ea-cx__n">{keys.length}</span>
          </header>
          <form onSubmit={create} className="ea-cx__new">
            <TextField className="min-w-0 flex-1" aria-label="Para qué es la llave" size="sm" value={name} onChange={(e) => setName(e.target.value)} placeholder="Para qué es, por ejemplo Claude Desktop" />
            <Button type="submit" size="sm" disabled={!name.trim()}>Crear llave</Button>
          </form>
          {fresh && (
            <div className="ea-cx__fresh">
              <TextField
                label="Tu llave nueva"
                hint="Cópiala ahora. No se vuelve a mostrar."
                value={fresh}
                readOnly
                copyable
                size="sm"
                inputClassName="ea-mono"
              />
            </div>
          )}
          <ul className="ea-cx__list ea-scroll">
            {keys.map((k) => (
              <li key={k.id} className="ea-cx__key">
                <Source name={k.name} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="ea-cx__name">
                    <span>{k.name}</span>
                    <i className={k.lastUsedAt ? "is-on" : ""} title={k.lastUsedAt ? "En uso" : "Sin usar"} aria-label={k.lastUsedAt ? "En uso" : "Sin usar"} />
                  </p>
                  <small title={`Creada ${ago(k.createdAt)}${k.lastUsedAt ? `, usada ${ago(k.lastUsedAt)}` : ", sin usar"}`}><code>{k.prefix}…</code> · {k.lastUsedAt ? `usada ${ago(k.lastUsedAt)}` : `sin usar · creada ${ago(k.createdAt)}`}</small>
                </div>
                <AlertDialog
                  trigger={<Button variant="ghost" size="sm" className="ea-cx__revoke">Revocar</Button>}
                  title={`¿Revocar la llave de ${k.name}?`}
                  description="Esa IA deja de poder leer y guardar en tu memoria desde ya. Tus recuerdos se quedan."
                  confirmLabel="Revocar llave"
                  cancelLabel="Dejarla"
                  danger
                  onConfirm={() => revoke(k.id)}
                />
              </li>
            ))}
            {keys.length === 0 && <li className="ea-cx__empty">Todavía no hay llaves. Crea una para tu primera IA.</li>}
          </ul>
          <p className="ea-cx__foot">Una llave por IA: así sabes quién preguntó qué y puedes cortar a una sola.</p>
        </section>

        <section className="ea-panel ea-cx__setup">
          <header className="ea-cx__head">
            <SegmentedControl
              aria-label="Cómo conectar"
              size="sm"
              value={setup}
              onChange={(v) => setSetup(v)}
              options={SETUPS.map((s) => ({ value: s.value, label: s.label, count: s.tag }))}
            />
          </header>
          {setup === "mcp" ? (
            <div className="ea-cx__body ea-scroll">
              <p className="ea-cx__how">Pégalo en <code>claude_desktop_config.json</code> o en <code>.cursor/mcp.json</code> y reinicia la app.{!fresh && " Crea una llave y aparece aquí sola."}</p>
              <Code language="json" filename="claude_desktop_config.json">{mcp}</Code>
            </div>
          ) : (
            <div className="ea-cx__body ea-scroll">
              <p className="ea-cx__how">Guarda la sesión al terminar y pregúntale a tu memoria antes de responder.{!fresh && " Crea una llave y aparece aquí sola."}</p>
              <Code language="bash" filename="Guardar una sesión">{`curl -X POST ${base}/api/v1/sessions \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '{"source":"Mi agente","text":"Usuario: Prefiero respuestas cortas"}'`}</Code>
              <Code language="bash" filename="Preguntarle a tu memoria">{`curl "${base}/api/v1/recall?q=como+le+gustan+las+respuestas" \\
  -H "Authorization: Bearer ${key}"`}</Code>
            </div>
          )}
          <p className="ea-cx__foot">Cuando la IA use su llave, cada consulta aparece en <Link href="/app/actividad">Actividad</Link>.</p>
        </section>
      </div>
    </>
  );
}
