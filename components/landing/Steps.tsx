const STEPS = [
  {
    n: "01",
    t: "Guarda",
    d: "Cada sesión y cada archivo, sin que hagas nada.",
    a: "Sesiones · Archivos",
  },
  {
    n: "02",
    t: "Ordena",
    d: "Se queda con los hechos. Descarta el ruido.",
    a: "Hechos · Contexto",
  },
  {
    n: "03",
    t: "Recuerda",
    d: "Le da a tu IA lo justo, cuando hace falta.",
    a: "MCP · API",
  },
];

export default function Steps() {
  return (
    <section id="como-funciona" className="gx-wrap py-28 md:py-40">
      <div className="gx-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="gx-h2 max-w-[12ch]">
          Guarda. Ordena.
          <br />
          <span className="gx-quiet">Recuerda.</span>
        </h2>
        <span className="gx-mono gx-label">01 · Cómo funciona</span>
      </div>

      <div className="mt-16 grid gap-12 md:mt-24 md:grid-cols-3 md:gap-8">
        {STEPS.map((s, i) => (
          <div key={s.n} className="gx-step gx-reveal" style={{ transitionDelay: `${i * 90}ms` }}>
            <span className="gx-step__n">{s.n}</span>
            <span className="gx-step__ascii gx-mono">{s.a}</span>
            <h3 className="gx-step__t">{s.t}</h3>
            <p className="gx-step__d">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
