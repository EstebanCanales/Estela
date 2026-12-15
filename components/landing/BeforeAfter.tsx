export default function BeforeAfter() {
  return (
    <section className="gx-wrap py-28 md:py-40">
      <h2 className="gx-h2 gx-reveal max-w-[14ch]">
        La misma pregunta.
        <br />
        <span className="gx-quiet">Otra respuesta.</span>
      </h2>

      <div className="mt-16 grid gap-4 md:mt-20 md:grid-cols-2">
        <div className="gx-chat gx-reveal">
          <div className="gx-chat__head">Sin Genio</div>
          <p className="gx-chat__me">Sigamos con el proyecto.</p>
          <p className="gx-chat__ai">Claro. ¿De qué proyecto hablamos? ¿Qué stack usan? ¿Cómo prefieres las respuestas?</p>
        </div>
        <div className="gx-chat gx-chat--on gx-reveal" style={{ transitionDelay: "90ms" }}>
          <div className="gx-chat__head">Con Genio</div>
          <p className="gx-chat__me">Sigamos con el proyecto.</p>
          <p className="gx-chat__ai">Genio, en Next.js y Postgres. Ayer quedamos en cerrar el landing. Voy corto.</p>
        </div>
      </div>
    </section>
  );
}
