import ConnectField from "./ConnectField";

const MCP = `{
  "mcpServers": {
    "genio": {
      "url": "https://genio-flame.vercel.app/mcp",
      "headers": { "Authorization": "Bearer gn_tu_llave" }
    }
  }
}`;

const API = `POST /api/v1/sessions      guarda una sesión
POST /api/v1/recall        pide contexto para una pregunta
GET  /api/v1/memories      lista lo que se recuerda
DEL  /api/v1/memories/:id  olvida un recuerdo`;

export default function Connect() {
  return (
    <section id="conectar" className="border-t border-[var(--line)]" aria-labelledby="connect-title">
      <div className="gx-wrap border-x border-[var(--line)]">
        <div className="relative h-[58svh] min-h-[420px]">
          <ConnectField />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[var(--onyx)] to-transparent" />
        </div>
        <div className="grid gap-12 px-6 pb-24 pt-4 md:px-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <h2 id="connect-title" className="gx-reveal font-[family-name:var(--mono)] text-[clamp(30px,4vw,52px)] leading-[1.08] tracking-[-0.03em] text-[var(--dim)]">
            Conecta <span className="text-[var(--alabaster)]">cualquier IA</span>
            <br />a la misma memoria
          </h2>
          <a href="/login" className="gx-btn gx-btn--light gx-reveal justify-self-start">
            Crear mi llave
          </a>
        </div>
        <div className="grid border-t border-[var(--line)] md:grid-cols-2">
          <div className="gx-reveal min-w-0 px-6 py-10 md:border-r md:border-[var(--line)] md:px-10">
            <p className="gx-mono gx-label mb-3">Para personas · MCP</p>
            <p className="mb-6 max-w-[44ch] text-[15px] leading-[1.55] text-[var(--mute)]">
              Pega esto en Claude, ChatGPT o Cursor y tu IA tendrá herramientas para recordar, buscar y olvidar.
            </p>
            <pre className="gx-term overflow-x-auto px-5 py-4 text-[12.5px] text-[var(--alabaster)]">{MCP}</pre>
          </div>
          <div className="gx-reveal min-w-0 border-t border-[var(--line)] px-6 py-10 md:border-t-0 md:px-10">
            <p className="gx-mono gx-label mb-3">Para empresas · API</p>
            <p className="mb-6 max-w-[44ch] text-[15px] leading-[1.55] text-[var(--mute)]">
              Tu agente guarda cada conversación con sus clientes y pide contexto antes de responder.
            </p>
            <pre className="gx-term overflow-x-auto px-5 py-4 text-[12.5px] text-[var(--alabaster)]">{API}</pre>
          </div>
        </div>
      </div>
    </section>
  );
}
