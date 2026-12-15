// Diagrama isométrico de las tres capas de Genio, en líneas.
const S = 30;
const C = Math.cos(Math.PI / 6) * S;
const N = Math.sin(Math.PI / 6) * S;
const P = (x: number, y: number, z: number) => [(x - y) * C, (x + y) * N - z * S] as const;
const pts = (a: (readonly [number, number])[]) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

type Box = { x: number; y: number; z: number; w: number; d: number; h: number; kind?: "slate" | "solid" | "ghost" };

function Cube({ b }: { b: Box }) {
  const { x, y, z, w, d, h } = b;
  const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const right = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
  const left = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
  const slate = b.kind === "slate";
  const solid = b.kind === "solid";
  const stroke = slate ? "#7d93a3" : solid ? "rgba(229,228,226,.85)" : "rgba(229,228,226,.55)";
  const dash = slate || solid ? undefined : "3 3";
  return (
    <g stroke={stroke} strokeWidth={1} strokeDasharray={dash} strokeLinejoin="round">
      <polygon points={pts(right)} fill={slate ? "rgba(83,104,120,.38)" : solid ? "#15171a" : "#0b0c0e"} />
      <polygon points={pts(left)} fill={slate ? "rgba(83,104,120,.22)" : solid ? "#101113" : "#090a0b"} />
      <polygon points={pts(top)} fill={slate ? "rgba(125,147,163,.5)" : solid ? "#1d1f23" : "#0d0e10"} />
    </g>
  );
}

function Plate({ z, label }: { z: number; label?: string }) {
  const t = 0.18;
  const top = [P(0, 0, z), P(6, 0, z), P(6, 6, z), P(0, 6, z)];
  const right = [P(6, 0, z - t), P(6, 6, z - t), P(6, 6, z), P(6, 0, z)];
  const left = [P(0, 6, z - t), P(6, 6, z - t), P(6, 6, z), P(0, 6, z)];
  return (
    <g stroke="rgba(229,228,226,.5)" strokeWidth={1}>
      <polygon points={pts(right)} fill="#0e0f11" />
      <polygon points={pts(left)} fill="#0c0d0f" />
      <polygon points={pts(top)} fill="rgba(13,14,16,.92)" />
      {/* retícula fina sobre la placa */}
      <g stroke="rgba(229,228,226,.07)">
        {[1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <line x1={P(i, 0, z)[0]} y1={P(i, 0, z)[1]} x2={P(i, 6, z)[0]} y2={P(i, 6, z)[1]} />
            <line x1={P(0, i, z)[0]} y1={P(0, i, z)[1]} x2={P(6, i, z)[0]} y2={P(6, i, z)[1]} />
          </g>
        ))}
      </g>
      {label && null}
    </g>
  );
}

const Z_TOP = 8.2, Z_MID = 4.4, Z_BOT = 0;

const AIS: Box[] = [
  { x: 0.6, y: 0.6, z: Z_TOP, w: 1.8, d: 1.8, h: 0.55, kind: "solid" },
  { x: 3.6, y: 0.6, z: Z_TOP, w: 1.8, d: 1.8, h: 0.55, kind: "solid" },
  { x: 0.6, y: 3.6, z: Z_TOP, w: 1.8, d: 1.8, h: 0.55, kind: "solid" },
  { x: 3.6, y: 3.6, z: Z_TOP, w: 1.8, d: 1.8, h: 0.55, kind: "slate" },
];

const MID: Box[] = [
  { x: 1.9, y: 1.9, z: Z_MID, w: 2.2, d: 2.2, h: 0.7, kind: "solid" },
  { x: 0.5, y: 2.5, z: Z_MID, w: 0.9, d: 1, h: 0.3 },
  { x: 2.5, y: 0.5, z: Z_MID, w: 1, d: 0.9, h: 0.3 },
];

const LIT = new Set(["1-3", "2-4", "3-2", "4-4", "4-1", "0-5", "5-0"]);
const GRID: Box[] = [];
for (let i = 0; i < 6; i++)
  for (let j = 0; j < 6; j++)
    GRID.push({ x: i + 0.1, y: j + 0.1, z: Z_BOT, w: 0.8, d: 0.8, h: LIT.has(`${i}-${j}`) ? 1.1 : 0.7, kind: LIT.has(`${i}-${j}`) ? "slate" : undefined });
const byDepth = (a: Box, b: Box) => a.x + a.y - (b.x + b.y);

const LABELS = [
  { n: "01", t: "Tus IAs", z: Z_TOP + 0.3, side: 1 },
  { n: "02", t: "MCP · API", z: Z_MID + 0.3, side: -1 },
  { n: "03", t: "Memoria", z: Z_BOT + 0.6, side: 1 },
];

const STEPS = [
  { k: "Captura", d: "Cada sesión, completa.", ring: "border border-[rgba(229,228,226,.7)] shadow-[0_0_14px_rgba(229,228,226,.2)]" },
  { k: "Extrae", d: "Solo los hechos.", ring: "bg-[var(--alabaster)] blur-[3px] scale-75" },
  { k: "Conecta", d: "Con lo que ya sabía.", ring: "border border-dashed border-[rgba(229,228,226,.6)]" },
  { k: "Recuerda", d: "Justo cuando importa.", ring: "border-2 border-[var(--slate-hi)] [border-left-color:transparent] [border-bottom-color:transparent]" },
];

export default function Layers() {
  const [ox, oy] = [0, 0];
  const conn = [P(3, 3, Z_TOP), P(3, 3, Z_MID + 0.7), P(3, 3, Z_MID - 0.2), P(3, 3, Z_BOT + 1.1)];
  const corners = [[0, 0], [6, 0], [0, 6], [6, 6]] as const;

  return (
    <section id="como-funciona" className="border-t border-[var(--line)]" aria-labelledby="layers-title">
      <div className="gx-wrap grid border-x border-[var(--line)] lg:grid-cols-[1.15fr_0.85fr]">
        <div className="relative flex items-center justify-center overflow-hidden border-b border-[var(--line)] px-4 py-16 lg:border-b-0 lg:border-r">
          <svg viewBox="-300 -330 600 600" className="w-full max-w-[600px]" role="img" aria-label="Tres capas: tus IAs arriba, MCP y API en el medio, la memoria abajo">
            <g transform={`translate(${ox} ${oy})`}>
              {/* columnas punteadas entre capas */}
              {corners.map(([x, y]) => {
                const a = P(x, y, Z_TOP - 0.18), b = P(x, y, Z_BOT);
                return <line key={`${x}${y}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="rgba(229,228,226,.16)" strokeDasharray="1 5" />;
              })}

              <Plate z={Z_BOT} />
              {[...GRID].sort(byDepth).map((b, i) => <Cube key={i} b={b} />)}

              {/* flujo vertical */}
              <path id="gx-flow" d={`M${conn[0][0]},${conn[0][1]} L${conn[3][0]},${conn[3][1]}`} stroke="rgba(125,147,163,.6)" strokeDasharray="2 4" />
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} r="2" fill="#e5e4e2">
                  <animateMotion dur="2.6s" begin={`${i * 0.52}s`} repeatCount="indefinite" path={`M${conn[0][0]},${conn[0][1]} L${conn[3][0]},${conn[3][1]}`} />
                </circle>
              ))}

              <Plate z={Z_MID} />
              {[...MID].sort(byDepth).map((b, i) => <Cube key={i} b={b} />)}

              <Plate z={Z_TOP} />
              {[...AIS].sort(byDepth).map((b, i) => <Cube key={i} b={b} />)}

              {/* etiquetas con líneas guía */}
              {LABELS.map((l) => {
                const a = l.side > 0 ? P(6, 0, l.z) : P(0, 6, l.z);
                const ex = a[0] + l.side * 46;
                return (
                  <g key={l.n} fontFamily="var(--mono)" fontSize="10" letterSpacing=".06em">
                    <circle cx={a[0]} cy={a[1]} r="2.2" fill="#e5e4e2" />
                    <polyline points={`${a[0]},${a[1]} ${ex},${a[1]} ${ex + l.side * 10},${a[1] - 10}`} fill="none" stroke="rgba(229,228,226,.5)" />
                    <text x={ex + l.side * 14} y={a[1] - 22} textAnchor={l.side > 0 ? "start" : "end"} fill="#5a5e62">{l.n}</text>
                    <text x={ex + l.side * 14} y={a[1] - 9} textAnchor={l.side > 0 ? "start" : "end"} fill="#e5e4e2">{l.t.toUpperCase()}</text>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        <div className="flex flex-col justify-center px-6 py-16 md:px-10">
          <p className="gx-mono gx-label mb-8">Cómo funciona</p>
          <h2 id="layers-title" className="gx-h2 gx-reveal">
            Tres capas.
            <br />
            <span className="gx-quiet">Cero repetirte.</span>
          </h2>
          <ol className="mt-12 border-l border-[var(--line-2)]">
            {STEPS.map((s, i) => (
              <li key={s.k} className="gx-reveal relative flex items-center gap-5 py-4 pl-6">
                <span className="absolute -left-px top-1/2 h-px w-4 bg-[var(--line-2)]" />
                <span className={`h-7 w-7 shrink-0 rounded-full ${s.ring}`} />
                <span className="gx-mono w-6 text-[var(--dim)]">0{i + 1}</span>
                <span className="text-[20px] tracking-[-0.02em]">{s.k}</span>
                <span className="ml-auto max-w-[44%] text-right text-[13px] leading-snug text-[var(--mute)] sm:text-[14px]">{s.d}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
