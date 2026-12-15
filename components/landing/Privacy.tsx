const VERBS = [
  { n: "01", t: "Ver", d: "Todo lo que Estela sabe de ti, en un lugar." },
  { n: "02", t: "Corregir", d: "Si algo cambió, lo cambias tú." },
  { n: "03", t: "Borrar", d: "Un clic y se olvida. De verdad." },
];

import AsciiVideo from "./AsciiVideo";
import { AURORA } from "./Hero";

export default function Privacy() {
  return (
    <section id="privacidad" className="relative overflow-hidden">
      <AsciiVideo sources={AURORA} box={[0.5, 0.5, 0.9]} boxMobile={[0.4, 0.3, 0.95]} levels={[0.25, 0.9]} intensity={0.85} interactive={false} className="gx-ascii gx-ascii--top" />
      <div className="gx-wrap relative z-10 pb-36 pt-[48svh] md:pb-52">
      <div className="gx-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="gx-h2">
          Tu memoria
          <br />
          <span className="gx-quiet">es tuya.</span>
        </h2>
      </div>
      <div className="gx-verbs gx-reveal mt-16 md:mt-20">
        {VERBS.map((v) => (
          <div key={v.n}>
            <span className="gx-step__n">{v.n}</span>
            <h3 className="mt-10 text-[28px] font-medium tracking-[-0.03em]">{v.t}</h3>
            <p className="mt-3 text-[15px] text-[var(--mute)]">{v.d}</p>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}
