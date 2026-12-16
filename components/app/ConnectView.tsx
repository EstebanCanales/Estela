"use client";

import Illo from "@/components/landing/Illo";
import { useEffect, useState } from "react";
import { api, ago } from "./api";
import { Source, changed } from "./bits";

type Key = { id: string; name: string; prefix: string; createdAt: string; lastUsedAt?: string };

function Code({ children }: { children: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="ea-code">
      <button
        className="ea-btn ea-btn--quiet"
        onClick={() => {
          navigator.clipboard?.writeText(children);
          setOk(true);
          setTimeout(() => setOk(false), 1400);
        }}
      >
        {ok ? "Copiado" : "Copiar"}
      </button>
      {children}
    </div>
  );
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

      <section className="ea-glass mt-10 p-5 sm:p-7">
        <h2 className="ea-h3">1. Tu llave</h2>
        <form onSubmit={create} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input className="ea-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Para qué es, por ejemplo: Claude Desktop" />
          <button className="gx-chrome">Crear llave</button>
        </form>
        {fresh && (
          <div className="mt-5">
            <p className="mb-2 text-[14px] text-[var(--mute)]">Cópiala ahora. No se vuelve a mostrar.</p>
            <div className="ea-key">{fresh}</div>
          </div>
        )}
        <div className="mt-5">
          {keys.map((k) => (
            <div key={k.id} className="ea-mem ea-keyrow !px-2 !py-3">
              <div className="flex items-center gap-3">
                <Source name={k.name} size={30} />
                <div>
                <p className="!text-[15px]">{k.name}</p>
                <small>{k.prefix}… · creada {ago(k.createdAt)}{k.lastUsedAt ? ` · usada ${ago(k.lastUsedAt)}` : " · sin usar"}</small>
                </div>
              </div>
              <div className="ea-mem__acts">
                <button className="ea-btn ea-btn--quiet ea-btn--danger" onClick={() => revoke(k.id)}>Revocar</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="ea-glass mt-6 p-5 sm:p-7">
        <h2 className="ea-h3">2. Claude Desktop o Cursor (MCP)</h2>
        <p className="mt-2 text-[15px] text-[var(--mute)]">
          Pega esto en <span className="text-[var(--alabaster)]">claude_desktop_config.json</span> o en <span className="text-[var(--alabaster)]">.cursor/mcp.json</span> y reinicia la app. Tu IA tendrá cuatro herramientas: recordar, guardar, guardar sesión y olvidar.
        </p>
        <Code>{mcp}</Code>
      </section>

      <section className="ea-glass mt-6 p-5 sm:p-7">
        <h2 className="ea-h3">3. Tu propio agente (API)</h2>
        <p className="mt-2 text-[15px] text-[var(--mute)]">Guarda una sesión al terminar y pregunta antes de responder.</p>
        <Code>{`curl -X POST ${base}/api/v1/sessions \\
  -H "Authorization: Bearer ${key}" \\
  -H "Content-Type: application/json" \\
  -d '{"source":"Mi agente","text":"Usuario: Prefiero respuestas cortas"}'`}</Code>
        <Code>{`curl "${base}/api/v1/recall?q=como+le+gustan+las+respuestas" \\
  -H "Authorization: Bearer ${key}"`}</Code>
      </section>
    </>
  );
}
