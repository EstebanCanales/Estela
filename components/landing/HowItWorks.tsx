import { rand } from "./dots";

// Esfera de partículas estática, generada en el servidor (sin JS en el cliente)
function ParticleSphere() {
  const r = rand(5);
  const dots: { x: number; y: number; o: number; s: number }[] = [];
  for (let i = 0; i < 1400; i++) {
    let x = r() * 2 - 1, y = r() * 2 - 1, z = r() * 2 - 1;
    const n = Math.hypot(x, y, z) || 1;
    x /= n; y /= n; z /= n;
    const rim = 1 - Math.abs(z);
    const pole = Math.abs(y) > 0.82 ? 0.35 : 0;
    dots.push({ x: 84 + x * 80, y: 84 + y * 80, o: Math.min(1, 0.15 + rim * 0.7 + pole + r() * 0.2), s: r() < 0.15 ? 1.4 : 0.9 });
  }
  return (
    <svg viewBox="0 0 168 168" className="h-[168px] w-[168px]" aria-hidden="true">
      {dots.map((d, i) => (
        <rect key={i} x={d.x.toFixed(1)} y={d.y.toFixed(1)} width={d.s} height={d.s} fill="#e5e4e2" opacity={d.o.toFixed(2)} />
      ))}
    </svg>
  );
}

const STEPS = [
  {
    n: "01",
    words: ["Captura", "Completa", "Ordenada"],
    text: "Cada sesión entra entera: mensajes, archivos y desde qué IA llegó.",
    art: <div className="gx-ring gx-ring--capture" />,
  },
  {
    n: "02",
    words: ["Extrae", "Precisa", "Al día"],
    text: "Un modelo saca los hechos importantes. Si algo cambió, actualiza el recuerdo viejo en vez de duplicarlo.",
    art: <div className="gx-ring gx-ring--extract" />,
  },
  {
    n: "03",
    words: ["Conecta", "Relacionada", "En el tiempo"],
    text: "Los recuerdos se enlazan entre sí y guardan desde cuándo son ciertos, para saber qué cambió y cuándo.",
    art: <ParticleSphere />,
  },
  {
    n: "04",
    words: ["Recuerda", "Rápida", "Relevante"],
    text: "Cuando tu IA pregunta, Genio busca por significado y por lo más reciente, y le da solo lo que sirve.",
    art: <div className="gx-ring gx-ring--recall" />,
  },
];

export default function HowItWorks() {
  return (
    <section id="como-funciona" className="border-t border-[var(--line)]" aria-labelledby="how-title">
      <div className="gx-wrap border-x border-[var(--line)]">
        <div className="flex flex-wrap items-end justify-between gap-6 px-6 pb-14 pt-24 md:px-10">
          <h2 id="how-title" className="gx-h2 gx-reveal max-w-[14ch]">
            Así se forma un recuerdo
          </h2>
          <p className="gx-mono gx-label">Cuatro pasos, cada vez que hablas con tu IA</p>
        </div>
        <div className="grid border-t border-[var(--line)] md:grid-cols-2">
          {STEPS.map((s, i) => (
            <article
              key={s.n}
              className={`gx-reveal flex min-h-[460px] flex-col justify-between px-6 py-12 md:px-12 ${i % 2 === 0 ? "md:border-r" : ""} ${i < 2 ? "border-b" : ""} border-[var(--line)] max-md:border-b`}
            >
              <div className="flex items-start justify-between">
                <span className="gx-mono gx-label">{s.n}</span>
                <div className="mr-[8%] mt-6 grid h-[200px] w-[200px] place-items-center">{s.art}</div>
              </div>
              <div className="grid grid-cols-[minmax(110px,auto)_1fr] gap-6 text-[15px] leading-[1.45]">
                <p className="text-[var(--alabaster)]">
                  {s.words.map((w) => (
                    <span key={w} className="block">
                      {w}
                    </span>
                  ))}
                </p>
                <p className="max-w-[34ch] text-[var(--mute)]">{s.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
