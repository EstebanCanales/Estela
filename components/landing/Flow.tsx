const FLOW = [
  { n: "01", t: "Hablas", d: "Con Claude, sobre tu proyecto." },
  { n: "02", t: "Estela escucha", d: "Guarda la sesión completa." },
  { n: "03", t: "Se queda con lo importante", d: "Tu stack, tus gustos, lo que decidiste." },
  { n: "04", t: "Otra IA pregunta", d: "Cursor ya sabe todo eso." },
];

export default function Flow() {
  return (
    <section id="flujo" className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal max-w-[14ch]">
        Así funciona.
        <br />
        <span className="gx-accent">Sin que hagas nada.</span>
      </h2>

      <ol className="gx-flow gx-reveal mt-16 md:mt-24">
        {FLOW.map((f, i) => (
          <li key={f.n} className="gx-flow__item">
            <div className="gx-flow__node">
              <span className="gx-flow__n">{f.n}</span>
              <h3 className="gx-flow__t">{f.t}</h3>
              <p className="gx-flow__d">{f.d}</p>
            </div>
            {i < FLOW.length - 1 && <span className="gx-flow__link" aria-hidden="true" />}
          </li>
        ))}
      </ol>
    </section>
  );
}
