"use client";

import Illo from "@/components/landing/Illo";
import { useEffect, useState } from "react";
import { api, ago } from "./api";
import { Source, changed } from "./bits";
import { CodeBlock } from "@/components/ui/code-block";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AlertDialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";

type Key = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt?: string };

function Code({ children, language, filename }: { children: string; language: string; filename?: string }) {
  return <CodeBlock className="ea-code" code={children} language={language} filename={filename} wrap />;
}

export default function ConnectView({ base, mcpPath }: { base: string; mcpPath: string }) {
  const [keys, setKeys] = useState<Key[]>([]);
  const [name, setName] = useState("");
  const [fresh, setFresh] = useState<string | null>(null);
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
      <div className="ea-hero">
        <div>
        <div className="ea-kick">Conectar</div>
        <h1 className="ea-h1 mt-3">
          Una memoria, <em>todas tus IAs.</em>
        </h1>
        <p className="ea-sub">Crea una llave y conecta Claude, Cursor o tu propio agente. Desde ahí guardan y recuerdan solos.</p>
        </div>
        <Illo name="api-gateway" base="/illos/" label="Cada IA pasa por la llave y llega a tu memoria" className="ea-hero__illo" />
      </div>

      <Card as="section" className="mt-10">
        <CardHeader titleAs="h2" title="1. Tu llave" description="Una por cada IA, así sabes quién preguntó qué y puedes cortar a una sola." />
        <CardContent>
          <form onSubmit={create} className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <TextField className="min-w-0 flex-1" label="Para qué es" value={name} onChange={(e) => setName(e.target.value)} placeholder="Por ejemplo: Claude Desktop" />
            <Button type="submit" disabled={!name.trim()}>Crear llave</Button>
          </form>
          {fresh && (
            <TextField
              className="mt-5"
              label="Tu llave nueva"
              hint="Cópiala ahora. No se vuelve a mostrar."
              value={fresh}
              readOnly
              copyable
              inputClassName="ea-mono"
            />
          )}
          {keys.length > 0 && (
            <ul className="ea-keys">
              {keys.map((k) => (
                <li key={k.id} className="ea-keyrow">
                  <Source name={k.name} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-[15px] text-[var(--alabaster)]">
                      {k.name}
                      <Badge tone={k.lastUsedAt ? "success" : "neutral"} dot>{k.lastUsedAt ? "En uso" : "Sin usar"}</Badge>
                    </p>
                    <small className="text-[12.5px] text-[var(--dim)]">{k.prefix}… · creada {ago(k.createdAt)}{k.lastUsedAt ? ` · usada ${ago(k.lastUsedAt)}` : ""}</small>
                  </div>
                  <AlertDialog
                    trigger={<Button variant="ghost" size="sm">Revocar</Button>}
                    title={`¿Revocar la llave de ${k.name}?`}
                    description="Esa IA deja de poder leer y guardar en tu memoria desde ya. Tus recuerdos se quedan."
                    confirmLabel="Revocar llave"
                    cancelLabel="Dejarla"
                    danger
                    onConfirm={() => revoke(k.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card as="section" className="mt-6">
        <CardHeader
          titleAs="h2"
          title="2. Claude Desktop o Cursor (MCP)"
          description="Pega esto en claude_desktop_config.json o en .cursor/mcp.json y reinicia la app. Tu IA tendrá cuatro herramientas: recordar, guardar, guardar sesión y olvidar."
        />
        <CardContent>
          <Code language="json" filename="claude_desktop_config.json">{mcp}</Code>
        </CardContent>
      </Card>

      <Card as="section" className="mt-6">
        <CardHeader titleAs="h2" title="3. Tu propio agente (API)" description="Guarda una sesión al terminar y pregunta antes de responder." />
        <CardContent>
          <Code language="bash" filename="Guardar una sesión">{`curl -X POST ${base}/api/v1/sessions \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '{"source":"Mi agente","text":"Usuario: Prefiero respuestas cortas"}'`}</Code>
          <Code language="bash" filename="Preguntarle a tu memoria">{`curl "${base}/api/v1/recall?q=como+le+gustan+las+respuestas" \\
  -H "Authorization: Bearer ${key}"`}</Code>
        </CardContent>
      </Card>
    </>
  );
}
