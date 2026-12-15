const AIS = ["Claude", "ChatGPT", "Cursor", "Gemini", "Tu agente"];

export default function Connect() {
  return (
    <section id="conectar" className="gx-wrap py-28 md:py-40">
      <div className="grid items-center gap-16 lg:grid-cols-[1fr_1.1fr]">
        <div className="gx-reveal">
          <span className="gx-mono gx-label">02 · Conectar</span>
          <h2 className="gx-h2 mt-8">
            Cualquier IA.
            <br />
            <span className="gx-quiet">Una memoria.</span>
          </h2>
          <p className="mt-6 max-w-[36ch] text-[17px] leading-snug text-[var(--mute)]">
            Se lo dices a una. Lo saben todas.
          </p>
          <div className="gx-chipline mt-10">
            {AIS.map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
        </div>

        <div className="gx-code gx-reveal">
          <div className="gx-code__bar">
            <span className="gx-mono gx-quiet">genio · api</span>
            <span className="gx-mono gx-live text-[var(--mute)]">MCP</span>
          </div>
          <pre>
            <i>POST</i> <b>/v1/memorias</b>
            {"\n"}
            {"{ "}
            <b>&quot;texto&quot;</b>: &quot;Prefiero respuestas cortas.&quot;{" }"}
            {"\n\n"}
            <i>GET</i> <b>/v1/recordar</b>?q=preferencias
            {"\n"}
            <span className="text-[var(--slate-hi)]">→</span> <b>&quot;Prefiere respuestas cortas.&quot;</b>
            {"\n\n"}
            <span className="gx-quiet">$</span> <b>genio</b> recordar &quot;¿qué stack usamos?&quot;
            {"\n"}
            <span className="text-[var(--slate-hi)]">→</span> Next.js, Postgres, pgvector <span className="gx-caret" />
          </pre>
        </div>
      </div>
    </section>
  );
}
