const STATS = [
  { k: "Recuerdos", v: "2 341", d: "+38 hoy" },
  { k: "Sesiones", v: "128", d: "+4 hoy" },
  { k: "Archivos", v: "36", d: "1,2 GB" },
  { k: "IAs conectadas", v: "4", d: "MCP · API" },
];

const MEMS = [
  { tag: "Hecho", t: "Tiene una cafetería en Tarrazú", src: "Claude", when: "hace 2 h" },
  { tag: "Preferencia", t: "Prefiere respuestas cortas", src: "ChatGPT", when: "ayer" },
  { tag: "Cambio", t: "Lanzamiento: 12 de marzo", old: "5 de marzo", src: "Cursor", when: "ayer", on: true },
  { tag: "Persona", t: "Su clienta principal es Ana", src: "Tu agente", when: "lun" },
];

const SESSIONS = [
  { ai: "Claude", t: "Plan de lanzamiento", n: "12 mensajes · 3 hechos", h: "10:42" },
  { ai: "ChatGPT", t: "Correo para Ana", n: "6 mensajes · 1 hecho", h: "09:15" },
  { ai: "Cursor", t: "Página de la tienda", n: "31 mensajes · 2 hechos", h: "ayer" },
];

const RECALL = [
  { t: "Su clienta principal es Ana", s: 0.94 },
  { t: "Prefiere respuestas cortas", s: 0.81 },
  { t: "Lanzamiento: 12 de marzo", s: 0.66 },
];

const NAV = ["Memoria", "Sesiones", "Archivos", "Conexiones", "Ajustes"];

export default function Product() {
  return (
    <section id="producto" className="relative overflow-hidden border-t border-[var(--line)]" aria-labelledby="product-title">
      {/* horizonte luminoso */}
      <div className="pointer-events-none absolute left-1/2 top-[260px] h-[1400px] w-[1400px] -translate-x-1/2 rounded-full bg-[var(--onyx)] shadow-[0_-1px_0_rgba(229,228,226,.5),0_-40px_120px_-20px_rgba(229,228,226,.22)]" />
      <div className="gx-wrap relative border-x border-[var(--line)] px-4 pb-24 pt-28 md:px-10">
        <div className="gx-reveal mx-auto max-w-[640px] text-center">
          <p className="gx-mono gx-label mb-6">El producto</p>
          <h2 id="product-title" className="gx-h2">
            Conoce <span className="gx-quiet">Genio</span>
          </h2>
          <p className="mt-5 text-[17px] text-[var(--mute)]">La capa de memoria de todas tus IAs.</p>
        </div>

        <div className="gx-win gx-reveal mx-auto mt-40 max-w-[1120px]" aria-label="Vista del panel de Genio" role="img">
          <div className="gx-win__bar">
            <span className="gx-dot3" /><span className="gx-dot3" /><span className="gx-dot3" />
            <span className="mx-auto rounded-md border border-[var(--line)] px-10 py-1 font-[family-name:var(--mono)] text-[11px] text-[var(--dim)] max-sm:px-3">genio.app/memoria</span>
          </div>
          <div className="grid grid-cols-[168px_1fr] max-md:grid-cols-1">
            {/* barra lateral */}
            <aside className="border-r border-[var(--line)] p-4 max-md:hidden">
              <div className="mb-6 flex items-center gap-2 text-[13px]">
                <svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><rect x="1" y="1" width="8" height="8" fill="currentColor" /><rect x="9" y="9" width="8" height="8" fill="currentColor" /></svg>
                Genio
              </div>
              <ul className="space-y-1 text-[13px]">
                {NAV.map((n, i) => (
                  <li key={n} className={`rounded-lg px-3 py-2 ${i === 0 ? "bg-[rgba(229,228,226,.07)] text-[var(--alabaster)]" : "text-[var(--mute)]"}`}>{n}</li>
                ))}
              </ul>
              <div className="gx-panel mt-10 p-3">
                <p className="gx-mono text-[9px] text-[var(--dim)]">Espacio</p>
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-[var(--line)]"><div className="h-full w-[38%] bg-[var(--alabaster)]" /></div>
                <p className="mt-2 text-[11px] text-[var(--mute)]">38% usado</p>
              </div>
            </aside>

            <div className="p-4 md:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 flex-1 items-center gap-2 rounded-lg border border-[var(--line)] bg-[#0a0b0c] px-3 text-[13px] text-[var(--dim)]">
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><circle cx="6" cy="6" r="4.5" stroke="currentColor" /><path d="M9.5 9.5 13 13" stroke="currentColor" /></svg>
                  Buscar en tu memoria…
                  <span className="ml-auto font-[family-name:var(--mono)] text-[10px]">⌘K</span>
                </div>
                <span className="gx-tag gx-tag--on max-sm:hidden">● En vivo</span>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-3 max-md:grid-cols-2">
                {STATS.map((s) => (
                  <div key={s.k} className="gx-panel p-4">
                    <p className="text-[12px] text-[var(--mute)]">{s.k}</p>
                    <p className="mt-3 text-[30px] leading-none tracking-[-0.04em]">{s.v}</p>
                    <p className="mt-2 font-[family-name:var(--mono)] text-[10px] text-[var(--dim)]">{s.d}</p>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_1fr]">
                <div className="gx-panel p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[13px]">Recuerdos recientes</p>
                    <span className="font-[family-name:var(--mono)] text-[10px] text-[var(--dim)]">VER TODO</span>
                  </div>
                  <ul className="divide-y divide-[var(--line)]">
                    {MEMS.map((m) => (
                      <li key={m.t} className="flex items-center gap-3 py-2.5">
                        <span className={`gx-tag w-[92px] justify-center ${m.on ? "gx-tag--on" : ""}`}>{m.tag}</span>
                        <span className="min-w-0 flex-1 truncate text-[13px]">
                          {m.old && <s className="mr-2 text-[var(--dim)]">{m.old}</s>}
                          {m.t}
                        </span>
                        <span className="text-[11px] text-[var(--dim)] max-sm:hidden">{m.src} · {m.when}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid gap-3">
                  <div className="gx-panel p-4">
                    <p className="mb-3 text-[13px]">Sesiones</p>
                    <ul className="space-y-2.5">
                      {SESSIONS.map((s) => (
                        <li key={s.t} className="flex items-center gap-3">
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--alabaster)] font-[family-name:var(--mono)] text-[10px] text-[var(--onyx)]">{s.ai[0]}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px]">{s.t}</span>
                            <span className="block text-[11px] text-[var(--dim)]">{s.ai} · {s.n}</span>
                          </span>
                          <span className="font-[family-name:var(--mono)] text-[10px] text-[var(--dim)]">{s.h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="gx-panel p-4">
                    <p className="text-[13px]">Contexto enviado</p>
                    <p className="mt-1 text-[11px] text-[var(--dim)]">ChatGPT preguntó: “¿Cómo le escribo a Ana?”</p>
                    <ul className="mt-3 space-y-2">
                      {RECALL.map((r) => (
                        <li key={r.t} className="grid grid-cols-[1fr_64px_34px] items-center gap-2 text-[12px]">
                          <span className="truncate">{r.t}</span>
                          <span className="h-1 overflow-hidden rounded-full bg-[var(--line)]"><span className="block h-full bg-[var(--slate-hi)]" style={{ width: `${r.s * 100}%` }} /></span>
                          <span className="text-right font-[family-name:var(--mono)] text-[10px] text-[var(--dim)]">{r.s.toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="gx-mono mt-5 text-center text-[10px] text-[var(--dim)]">Datos de ejemplo</p>
      </div>
    </section>
  );
}
