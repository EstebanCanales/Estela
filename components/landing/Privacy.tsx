const VERBS = [
  { n: "01", t: "Ver", d: "Todo lo que Genio sabe de ti, en un lugar." },
  { n: "02", t: "Corregir", d: "Si algo cambió, lo cambias tú." },
  { n: "03", t: "Borrar", d: "Un clic y se olvida. De verdad." },
];

export default function Privacy() {
  return (
    <section id="privacidad" className="gx-wrap py-28 md:py-40">
      <div className="gx-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="gx-h2">
          Tu memoria
          <br />
          <span className="gx-quiet">es tuya.</span>
        </h2>
        <span className="gx-mono gx-label">03 · Privacidad</span>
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
    </section>
  );
}
