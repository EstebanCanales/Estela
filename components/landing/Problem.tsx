const CHIPS = [
  { t: "Cada chat empieza en blanco", ic: "01", x: "6%", y: "18%", r: "-4deg", d: "0s" },
  { t: "Repites tu contexto otra vez", ic: "02", x: "58%", y: "8%", r: "5deg", d: "-2s" },
  { t: "Tus IAs no se hablan", ic: "03", x: "30%", y: "52%", r: "-2deg", d: "-4s" },
  { t: "Tus archivos se pierden", ic: "04", x: "66%", y: "60%", r: "3deg", d: "-1s" },
];

const SPARKS = [
  ["12%", "70%"], ["48%", "20%"], ["88%", "34%"], ["22%", "40%"], ["80%", "88%"], ["40%", "92%"],
];

export default function Problem() {
  return (
    <section className="relative border-t border-[var(--line)]" aria-labelledby="problem-title">
      <div className="gx-wrap border-x border-[var(--line)] px-6 pb-20 pt-28 md:px-10">
        <h2 id="problem-title" className="gx-h2 gx-reveal mx-auto max-w-[14ch] text-center">
          Tu IA olvida.
          <br />
          <span className="gx-quiet">Todo. Siempre.</span>
        </h2>
        <div className="relative mx-auto mt-16 h-[300px] max-w-[980px] max-md:h-auto max-md:space-y-3">
          {SPARKS.map(([x, y], i) => (
            <span key={i} className="absolute hidden h-[3px] w-[3px] rounded-full bg-[var(--alabaster)] opacity-50 md:block" style={{ left: x, top: y }} />
          ))}
          {CHIPS.map((c) => (
            <span
              key={c.t}
              className="gx-chip max-md:!relative max-md:!left-0 max-md:!top-0 max-md:!rotate-0 max-md:flex max-md:w-fit"
              style={{ left: c.x, top: c.y, rotate: c.r, animationDelay: c.d }}
            >
              <span className="gx-chip__ic">{c.ic}</span>
              {c.t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
