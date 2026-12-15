import AsciiVideo from "./AsciiVideo";
import { FUEGO, OLAS, GAVIOTA } from "./Hero";

const STEPS = [
  { n: "01", t: "Guarda", d: "Cada sesión y cada archivo, sin que hagas nada.", src: FUEGO, img: undefined, box: [0.5, 0.55, 1.15], lv: [0.1, 0.8] },
  { n: "02", t: "Ordena", d: "Se queda con los hechos. Descarta el ruido.", src: OLAS, img: undefined, box: [0.5, 0.36, 1.45], lv: [0.12, 0.7] },
  { n: "03", t: "Recuerda", d: "Le da a tu IA lo justo, cuando hace falta.", src: undefined, img: GAVIOTA, box: [0.36, 0.45, 1.6], lv: [0.1, 0.75] },
] as const;

export default function Steps() {
  return (
    <section id="como-funciona" className="gx-wrap py-28 md:py-40">
      <h2 className="gx-h2 gx-reveal max-w-[12ch]">
        Guarda. Ordena.
        <br />
        <span className="gx-quiet">Recuerda.</span>
      </h2>

      <div className="mt-16 grid gap-4 md:mt-24 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <article key={s.n} className="gx-card gx-reveal" style={{ transitionDelay: `${i * 90}ms` }}>
            <div className="gx-card__media">
              <AsciiVideo
                sources={s.src ? [...s.src] : undefined}
                image={s.img}
                cell={4}
                cellMobile={4}
                box={[s.box[0], s.box[1], s.box[2]]}
                levels={[s.lv[0], s.lv[1]]}
                className="gx-ascii gx-ascii--card"
              />
              <span className="gx-card__n">{s.n}</span>
            </div>
            <div className="gx-card__body">
              <h3 className="gx-step__t !mt-0">{s.t}</h3>
              <p className="gx-step__d">{s.d}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
