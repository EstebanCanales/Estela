const ITEMS = [
  { k: "Ver", d: "Cada recuerdo muestra de qué sesión salió y desde cuándo es cierto." },
  { k: "Corregir", d: "Si algo está mal, lo editas y todas tus IAs lo sabrán desde ese momento." },
  { k: "Borrar", d: "Olvida un recuerdo, una sesión o todo. Sin pedir permiso a nadie." },
];

export default function Privacy() {
  return (
    <section id="privacidad" className="border-t border-[var(--line)]" aria-labelledby="privacy-title">
      <div className="gx-wrap grid border-x border-[var(--line)] lg:grid-cols-[0.9fr_1.1fr]">
        <div className="gx-reveal px-6 py-24 md:px-10 lg:border-r lg:border-[var(--line)]">
          <p className="gx-mono gx-label mb-8">Privacidad</p>
          <h2 id="privacy-title" className="gx-h2">
            Tu memoria
            <br />
            <span className="gx-quiet">es tuya.</span>
          </h2>
          <p className="mt-8 max-w-[40ch] text-[16px] leading-[1.6] text-[var(--mute)]">
            La memoria de cada cuenta vive aislada. Ninguna otra persona ni empresa conectada puede leerla.
          </p>
        </div>
        <ol className="grid">
          {ITEMS.map((x, i) => (
            <li key={x.k} className="gx-reveal grid grid-cols-[64px_1fr] items-baseline gap-4 border-t border-[var(--line)] px-6 py-10 first:border-t-0 md:px-10 max-lg:first:border-t">
              <span className="gx-mono gx-label">0{i + 1}</span>
              <div>
                <p className="text-[28px] tracking-[-0.03em]">{x.k}</p>
                <p className="mt-2 max-w-[44ch] text-[15px] leading-[1.55] text-[var(--mute)]">{x.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
