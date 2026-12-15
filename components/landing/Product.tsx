const MEMS = [
  { k: "Preferencia", t: "Prefiere respuestas cortas, sin rodeos.", s: "Claude", d: "hoy" },
  { k: "Proyecto", t: "Genio usa Next.js, Postgres y pgvector.", s: "Cursor", d: "hoy" },
  { k: "Decisión", t: "El landing va antes que el producto.", s: "ChatGPT", d: "ayer" },
  { k: "Persona", t: "Trabaja en backend. Escribe en español.", s: "Claude", d: "12 dic" },
  { k: "Archivo", t: "Referencias de diseño: 19 imágenes.", s: "Tu agente", d: "10 dic" },
];

export default function Product() {
  return (
    <section id="producto" className="gx-wrap py-28 md:py-40">
      <div className="gx-reveal flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <h2 className="gx-h2 max-w-[13ch]">
          Todo lo que sabe,
          <br />
          <span className="gx-quiet">a la vista.</span>
        </h2>
        <p className="max-w-[30ch] text-[17px] text-[var(--mute)]">Cada recuerdo con su origen y su fecha.</p>
      </div>

      <div className="gx-app gx-reveal mt-16 md:mt-20">
        <aside className="gx-app__side">
          <div className="gx-app__brand"><span className="gx-dot3 !bg-[var(--slate-hi)]" /> Genio</div>
          <nav>
            <a className="is-on">Memorias <em>1.284</em></a>
            <a>Sesiones <em>312</em></a>
            <a>Conexiones <em>4</em></a>
            <a>Ajustes</a>
          </nav>
        </aside>
        <div className="gx-app__main">
          <div className="gx-app__search">
            <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true"><circle cx="6.5" cy="6.5" r="5" stroke="currentColor" /><path d="M10.5 10.5 14 14" stroke="currentColor" /></svg>
            <span>¿qué stack usamos?</span>
            <span className="gx-caret !h-[13px] !w-[7px]" />
          </div>
          <ul className="gx-app__list">
            {MEMS.map((m, i) => (
              <li key={i} className={i === 1 ? "is-hit" : undefined}>
                <span className="gx-app__k">{m.k}</span>
                <span className="gx-app__t">{m.t}</span>
                <span className="gx-app__s">{m.s}</span>
                <span className="gx-app__d">{m.d}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
