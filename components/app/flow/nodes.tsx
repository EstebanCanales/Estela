"use client";
// Los nodos del lienzo. Leen el modelo y lo que está encendido de un contexto, así
// encender un camino no cambia los nodos (React Flow no tiene que volver a medirlos).
import Link from "next/link";
import { createContext, memo, useContext } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { LOGOS } from "@/components/landing/logos";
import { LogoMark } from "@/components/landing/Logo";
import { ago, KIND_LABEL, plural } from "../api";
import type { Lit, Model } from "./data";
import type { FlowNode } from "./layout";
import { ROWS } from "./layout";
import { IcArrowRight, IcClock } from "../icons";

export type Ctx = {
  model: Model;
  /** El camino encendido por un clic. */
  lit: Lit | null;
  /** Lo que coincide con la búsqueda. */
  match: Lit | null;
  sel: string | null;
  selRow: string | null;
  pickRow: (id: string) => void;
};
export const FlowCtx = createContext<Ctx | null>(null);
const useFlow = () => useContext(FlowCtx)!;

/** on: parte del camino; dim: fuera de él; hit: coincide con la búsqueda. */
function stateOf(c: Ctx, id: string) {
  const s: string[] = [];
  if (c.sel === id) s.push("is-sel");
  if (c.lit) s.push(c.lit.nodes.has(id) ? "is-on" : "is-dim");
  else if (c.match) s.push(c.match.nodes.has(id) ? "is-hit" : "is-dim");
  return s.join(" ");
}

export const day = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short" }).replace(".", "") : "";

/** El logo de una IA cuando lo tenemos; la marca de Estela para lo que hiciste tú; si no, la inicial. */
export function Logo({ name, size = 16 }: { name: string; size?: number }) {
  const key = Object.keys(LOGOS).find((k) => name.toLowerCase().includes(k.toLowerCase()));
  const mine = /^(web|t[uú]|escrito a mano|corregido a mano|manual|api)\b/i.test(name);
  return (
    <span className="ef-logo" style={{ width: size + 8, height: size + 8 }} aria-hidden="true">
      {key ? (
        <svg viewBox="0 0 24 24" width={size * 0.8} height={size * 0.8}>
          <path d={LOGOS[key]} fill="currentColor" />
        </svg>
      ) : mine ? (
        <LogoMark size={size * 0.85} />
      ) : (
        <b style={{ fontSize: size * 0.7 }}>{name.trim().charAt(0).toUpperCase()}</b>
      )}
    </span>
  );
}

/** Una tabla, como en el visor de esquemas: el borde y dos líneas. */
const IcTable = () => (
  <svg className="ef-ic" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
    <path d="M2.5 6.5h11M6.5 6.5V13" />
  </svg>
);

const In = () => <Handle type="target" position={Position.Left} isConnectable={false} className="ef-h" />;
const Out = () => <Handle type="source" position={Position.Right} isConnectable={false} className="ef-h" />;

/* ───────── columna 1: fuentes ───────── */

export const SourceNode = memo(function SourceNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const s = c.model.sources.find((x) => x.id === id);
  if (!s) return null;
  return (
    <div className={`ef-n ef-src ${stateOf(c, id)}`}>
      <Logo name={s.name} />
      <div className="ef-src__txt">
        <b>{s.name}</b>
        <small>
          {plural(s.sessions.length, "sesión", "sesiones")} · {plural(s.memories.length, "recuerdo", "recuerdos")}
        </small>
      </div>
      <Out />
    </div>
  );
});

export const KeyNode = memo(function KeyNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const k = c.model.keys.find((x) => x.id === id);
  if (!k) return null;
  return (
    <div className={`ef-n ef-src ef-key ${stateOf(c, id)}`}>
      <Logo name={k.key.name} />
      <div className="ef-src__txt">
        <b>{k.key.name}</b>
        <small>
          <code>{k.key.prefix}…</code> · {k.key.lastUsedAt ? ago(k.key.lastUsedAt) : "sin usar"}
        </small>
      </div>
      <Out />
    </div>
  );
});

/* ───────── columna 2: sesiones ───────── */

export const SessionNode = memo(function SessionNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const s = c.model.ses.get(id);
  if (!s) return null;
  return (
    <div className={`ef-n ef-ses ${stateOf(c, id)}`}>
      <In />
      <b className="ef-ses__t">{s.title}</b>
      <small className="ef-ses__m">
        <span>{day(s.createdAt)}</span>
        <span>{plural(s.memoryIds.length, "recuerdo", "recuerdos")}</span>
      </small>
      <Out />
    </div>
  );
});

export const MoreNode = memo(function MoreNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  return (
    <div className={`ef-n ef-more ${stateOf(c, id)}`}>
      <In />
      <span>+{plural(c.model.moreSessions, "sesión", "sesiones")} más</span>
      <Out />
    </div>
  );
});

export const LooseNode = memo(function LooseNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const n = c.model.loose.length;
  const last = c.model.loose.reduce((a, x) => (x.updatedAt > a ? x.updatedAt : a), "");
  return (
    <div className={`ef-n ef-ses ef-loose ${stateOf(c, id)}`}>
      <In />
      <b className="ef-ses__t">Sin sesión</b>
      <small className="ef-ses__m">
        <span>{day(last)}</span>
        <span>{plural(n, "recuerdo", "recuerdos")}</span>
      </small>
      <Out />
    </div>
  );
});

/* ───────── columna 3: Estela ───────── */

export const EstelaNode = memo(function EstelaNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const e = c.model.engine;
  return (
    <div className={`ef-n ef-est ${stateOf(c, id)}`}>
      <In />
      <div className="ef-est__head">
        <span className="ef-est__mark"><LogoMark size={16} /></span>
        <div>
          <b>Estela</b>
          <small>Extrae, une y corrige</small>
        </div>
      </div>
      <dl className="ef-est__stats">
        <div><dt>Guardados</dt><dd>{e.saved}</dd></div>
        <div><dt>Repetidos</dt><dd>{e.repeated}</dd></div>
        <div><dt>Corregidos</dt><dd>{e.corrected}</dd></div>
      </dl>
      <Out />
    </div>
  );
});

/* ───────── columna 4: recuerdos, una tabla por tipo ───────── */

export const TableNode = memo(function TableNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const k = c.model.kinds.find((x) => x.id === id);
  if (!k) return null;
  const on = c.lit?.rows ?? c.match?.rows ?? null;
  // Lo encendido va primero, para que se vea aunque la tabla tenga muchas filas.
  const mems = on && on.size ? [...k.mems].sort((a, b) => Number(on.has(b.id)) - Number(on.has(a.id))) : k.mems;
  const rest = k.mems.length - ROWS;
  return (
    <div className={`ef-n ef-tbl ${stateOf(c, id)}`}>
      <In />
      <div className="ef-tbl__head">
        <IcTable />
        <b>{KIND_LABEL[k.kind]}</b>
        <small>{k.mems.length}</small>
      </div>
      <ul className="ef-tbl__rows">
        {mems.slice(0, ROWS).map((m) => {
          const cls = c.selRow === m.id ? "is-sel" : on ? (on.has(m.id) ? "is-on" : "is-off") : "";
          return (
            <li key={m.id}>
              <button
                type="button"
                className={`ef-row ${cls}`}
                title={m.text}
                onClick={(e) => {
                  e.stopPropagation();
                  c.pickRow(m.id);
                }}
              >
                <span className="ef-row__t">{m.text}</span>
                <time className="ef-row__d" dateTime={m.updatedAt}>{day(m.updatedAt)}</time>
              </button>
            </li>
          );
        })}
      </ul>
      {rest > 0 && <div className="ef-tbl__foot">+{rest} más</div>}
      <Out />
    </div>
  );
});

/* ───────── columna 5: consultas ───────── */

export const AskNode = memo(function AskNode({ id }: NodeProps<FlowNode>) {
  const c = useFlow();
  const a = c.model.asks.find((x) => x.id === id);
  if (!a) return null;
  const last = a.events[0];
  return (
    <div className={`ef-n ef-ask ${stateOf(c, id)}`}>
      <In />
      <div className="ef-ask__top">
        <Logo name={a.via} />
        <b>{a.name}</b>
        <small>{a.events.length}</small>
      </div>
      <p className="ef-ask__q">
        <span>“{last.text}”</span>
      </p>
      <small className="ef-ask__m"><IcClock size={12} />{ago(last.at)}</small>
    </div>
  );
});

/* ───────── rótulos y vacío ───────── */

export const LabelNode = memo(function LabelNode({ data }: NodeProps<FlowNode>) {
  return <div className="ef-lbl">{data.ref}</div>;
});

export const EmptyNode = memo(function EmptyNode() {
  return (
    <div className="ef-n ef-empty">
      <span className="ef-est__mark"><LogoMark size={18} /></span>
      <b>Conecta tu primera IA</b>
      <p>Cuando una IA guarde una conversación, aquí verás de dónde vienen tus recuerdos y quién los consulta.</p>
      <Link href="/app/conectar" className="ef-btn ef-btn--primary nodrag nopan">
        Conectar <IcArrowRight size={14} />
      </Link>
    </div>
  );
});

export const nodeTypes = {
  source: SourceNode,
  key: KeyNode,
  session: SessionNode,
  more: MoreNode,
  loose: LooseNode,
  estela: EstelaNode,
  table: TableNode,
  ask: AskNode,
  label: LabelNode,
  empty: EmptyNode,
};
