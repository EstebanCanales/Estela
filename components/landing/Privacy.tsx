const ITEMS = [
  { k: "Ver", d: "Cada recuerdo y su origen." },
  { k: "Corregir", d: "Lo cambias. Todas lo saben." },
  { k: "Borrar", d: "Uno, una sesión o todo." },
];

const SPARKS = [
  [14, 30], [22, 62], [31, 18], [44, 40], [57, 22], [66, 58], [74, 28], [83, 50], [90, 20], [38, 70], [62, 76],
];

export default function Privacy() {
  return (
    <section id="privacidad" className="gx-dome border-t border-[var(--line)]" aria-labelledby="privacy-title">
      <div className="gx-dome__arc gx-dome__arc2" aria-hidden="true" />
      <div className="gx-dome__arc" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[300px]" aria-hidden="true">
        {SPARKS.map(([x, y], i) => (
          <span
            key={i}
            className="absolute rounded-full bg-[var(--alabaster)]"
            style={{ left: `${x}%`, top: `${y}%`, width: i % 3 ? 2 : 3, height: i % 3 ? 2 : 3, opacity: 0.25 + (i % 4) * 0.15 }}
          />
        ))}
        <span className="gx-spark" style={{ left: "27%", top: "34%" }} />
        <span className="gx-spark" style={{ left: "71%", top: "46%", opacity: 0.6 }} />
      </div>
      <div className="gx-wrap relative border-x border-[var(--line)] px-6 pb-24 pt-[230px] text-center md:px-10">
        <p className="gx-mono gx-label mb-6">Privacidad</p>
        <h2 id="privacy-title" className="gx-h2 gx-reveal">
          Tu memoria
          <br />
          <span className="gx-quiet">es tuya.</span>
        </h2>
        <p className="gx-reveal mx-auto mt-6 max-w-[34ch] text-[16px] text-[var(--mute)]">Aislada por cuenta. Nadie más la lee.</p>
        <ol className="gx-reveal mx-auto mt-16 grid max-w-[920px] gap-3 text-left sm:grid-cols-3">
          {ITEMS.map((x, i) => (
            <li key={x.k} className="rounded-2xl border border-[var(--line)] bg-[#0d0e10]/80 p-6 backdrop-blur">
              <span className="gx-num block text-[44px]">0{i + 1}</span>
              <p className="mt-8 text-[22px] tracking-[-0.02em]">{x.k}</p>
              <p className="mt-1.5 text-[14px] text-[var(--mute)]">{x.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
