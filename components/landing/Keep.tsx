import MemoryOrb from "./MemoryOrb";

const KINDS = [
  { k: "Hechos", d: "Quién es, a qué se dedica, con quién trabaja." },
  { k: "Preferencias", d: "Cómo le gusta que le respondan y qué evitar." },
  { k: "Archivos", d: "Documentos y notas que la IA puede volver a leer." },
  { k: "Sesiones", d: "Cada conversación completa, con fecha y origen." },
];

export default function Keep() {
  return (
    <section className="relative border-t border-[var(--line)]" aria-labelledby="keep-title">
      <div className="gx-wrap grid border-x border-[var(--line)] lg:grid-cols-[1.1fr_1fr]">
        <div className="relative h-[62svh] min-h-[420px] border-b border-[var(--line)] lg:h-auto lg:min-h-[720px] lg:border-b-0 lg:border-r">
          <MemoryOrb />
          <div className="absolute bottom-6 left-6 flex items-stretch md:left-10">
            <div className="rounded-l-2xl rounded-r-[26px] bg-[#161718] px-7 py-6 text-[19px] leading-[1.15] tracking-[-0.02em]">
              ¿Qué le vas
              <br />a enseñar?
            </div>
            <div className="ml-1 grid w-[86px] place-items-center rounded-2xl bg-[#161718]">
              <svg width="34" height="34" viewBox="0 0 18 18" aria-hidden="true">
                <rect x="1" y="1" width="8" height="8" fill="currentColor" />
                <rect x="9" y="9" width="8" height="8" fill="currentColor" />
              </svg>
            </div>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-16 px-6 py-16 md:px-10 lg:py-20">
          <div className="gx-reveal">
            <p className="gx-mono gx-label mb-8">Lo que le das, se queda</p>
            <h2 id="keep-title" className="gx-h2">
              Lo explicas una vez.
              <br />
              <span className="gx-quiet">Tu IA lo recuerda siempre.</span>
            </h2>
            <p className="mt-8 max-w-[44ch] text-[17px] leading-[1.6] text-[var(--mute)]">
              Hoy cada chat empieza en blanco y repites tu contexto una y otra vez. Con Genio, todo lo que compartes se vuelve
              memoria ordenada que cualquier IA conectada puede consultar.
            </p>
          </div>
          <dl className="gx-reveal grid gap-px overflow-hidden border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2">
            {KINDS.map((x) => (
              <div key={x.k} className="bg-[var(--onyx)] p-6">
                <dt className="gx-mono text-[var(--alabaster)]">■ {x.k}</dt>
                <dd className="mt-3 text-[15px] leading-[1.5] text-[var(--mute)]">{x.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
