import Illo from "./Illo";

const FLOW = [
  { n: "01", t: "Hablas", d: "Con Claude, sobre tu proyecto.", illo: "notifications", a: "Un mensaje llega al teléfono" },
  { n: "02", t: "Estela escucha", d: "Guarda la sesión completa.", illo: "uploads", a: "La sesión entra en partes y se guarda completa" },
  { n: "03", t: "Se queda con lo importante", d: "Tu stack, tus gustos, lo que decidiste.", illo: "memory-grid", a: "Los recuerdos se acomodan en una cuadrícula" },
  { n: "04", t: "Otra IA pregunta", d: "Cursor ya sabe todo eso.", illo: "database", a: "Una pregunta entra y salen los recuerdos que la responden" },
];

export default function Flow() {
  return (
    <section id="flujo" className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal max-w-[14ch]">
        Así funciona.
        <br />
        <span className="gx-accent">Sin que hagas nada.</span>
      </h2>

      <ol className="gx-illogrid mt-14 md:mt-20">
        {FLOW.map((f) => (
          <li key={f.n} className="gx-reveal">
            <Illo name={f.illo} label={f.a} />
            <div className="gx-illocap">
              <span className="gx-flow__n">{f.n}</span>
              <div>
                <h3 className="gx-flow__t">{f.t}</h3>
                <p className="gx-flow__d">{f.d}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
