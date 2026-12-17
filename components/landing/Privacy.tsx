import Illo from "./Illo";

const VERBS = [
  { n: "01", t: "Ver", d: "Todo lo que Estela sabe de ti, ordenado en un lugar.", illo: "record-drawers", a: "Un archivero abierto con tus recuerdos" },
  { n: "02", t: "Corregir y borrar", d: "Si algo cambió, lo cambias. Si sobra, se olvida.", illo: "migration", a: "Un recuerdo pasa a su versión corregida" },
  { n: "03", t: "Con tu llave", d: "Ninguna IA entra sin una llave tuya. La quitas cuando quieras.", illo: "encryption", a: "Solo una llave abre la memoria" },
];

export default function Privacy() {
  return (
    <section id="privacidad" className="gx-wrap gx-sec">
      <h2 className="gx-h2 gx-reveal">
        Tu memoria
        <br />
        <span className="gx-accent">es tuya.</span>
      </h2>
      <ol className="gx-illorows mt-14 md:mt-20">
        {VERBS.map((v) => (
          <li key={v.n} className="gx-reveal">
            <Illo name={v.illo} label={v.a} />
            <div className="gx-illocap gx-illocap--big">
              <span className="gx-flow__n">{v.n}</span>
              <div>
                <h3 className="gx-flow__t">{v.t}</h3>
                <p className="gx-flow__d">{v.d}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
