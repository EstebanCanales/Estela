"use client";
// Flujo: tu memoria como un flujo de nodos. De izquierda a derecha: de dónde vienen
// tus recuerdos (IAs y llaves), las sesiones, Estela, los recuerdos por tipo y qué
// IAs los consultan. Tocar un nodo enciende su camino y abre el panel de la derecha.
import "@xyflow/react/dist/base.css";
import "./flow.css";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Edge,
  type FitViewOptions,
} from "@xyflow/react";
import { errMsg, KIND_LABEL } from "../api";
import { IcClose, IcSearch } from "../icons";
import { buildModel, loadRaw, related, search, type Kind, type Model, type Pick } from "./data";
import { emptyLayout, layout, type FlowNode } from "./layout";
import { FlowCtx, nodeTypes, type Ctx } from "./nodes";
import SidePanel from "./SidePanel";

const ARIA = {
  "controls.ariaLabel": "Controles del lienzo",
  "controls.zoomIn.ariaLabel": "Acercar",
  "controls.zoomOut.ariaLabel": "Alejar",
  "controls.fitView.ariaLabel": "Ajustar a la vista",
  "minimap.ariaLabel": "Minimapa",
  "node.a11yDescription.default": "Enter o espacio para ver el detalle.",
};

const PHONE = "(max-width: 860px)";
function usePhone() {
  return useSyncExternalStore(
    (cb) => {
      const q = matchMedia(PHONE);
      q.addEventListener("change", cb);
      return () => q.removeEventListener("change", cb);
    },
    () => matchMedia(PHONE).matches,
    () => false
  );
}

export default function FlowView() {
  const [model, setModel] = useState<Model | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let live = true;
    const load = () =>
      loadRaw()
        .then((r) => live && (setModel(buildModel(r)), setErr("")))
        .catch((e) => live && setErr(errMsg(e)));
    load();
    // Otras partes de la app avisan cuando algo cambia (se guardó, se borró…).
    window.addEventListener("estela:cambio", load);
    return () => {
      live = false;
      window.removeEventListener("estela:cambio", load);
    };
  }, []);

  return (
    <section className="ef ea-fill" aria-label="Flujo de tu memoria">
      {model ? (
        <ReactFlowProvider>
          <Canvas model={model} />
        </ReactFlowProvider>
      ) : (
        <div className="ef-wait" role={err ? "alert" : "status"}>
          {err || <><span className="ef-spin" aria-hidden="true" />Cargando el flujo…</>}
        </div>
      )}
    </section>
  );
}

function Canvas({ model }: { model: Model }) {
  const phone = usePhone();
  const rf = useReactFlow();
  const [q, setQ] = useState("");
  const [off, setOff] = useState<Set<Kind>>(new Set());
  const [chosen, setPick] = useState<Pick | null>(null);

  const base = useMemo(() => (model.empty ? emptyLayout() : layout(model, off)), [model, off]);
  // Al recargar los datos, lo que estaba abierto puede ya no existir (se borró o se filtró).
  const pick = useMemo(() => {
    if (!chosen) return null;
    if (chosen.type === "mem") return model.mem.has(chosen.id) && !off.has(model.mem.get(chosen.id)!.kind) ? chosen : null;
    return base.nodes.some((n) => n.id === chosen.id) ? chosen : null;
  }, [chosen, model, base, off]);
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(base.nodes);
  // Lo que la persona movió a mano se queda donde lo dejó aunque cambien los filtros.
  const moved = useRef(new Set<string>());
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setNodes((prev) => {
      const old = new Map(prev.map((n) => [n.id, n]));
      return base.nodes.map((n) => {
        const p = old.get(n.id);
        return p ? { ...n, position: moved.current.has(n.id) ? p.position : n.position, measured: p.measured } : n;
      });
    });
  }, [base, setNodes]);

  // Cuando la cuenta pasa de vacía a tener algo (o al revés), el lienzo se vuelve a ajustar.
  const wasEmpty = useRef(model.empty);
  useEffect(() => {
    if (wasEmpty.current === model.empty) return;
    wasEmpty.current = model.empty;
    const t = setTimeout(() => void rf.fitView({ padding: 0.1, maxZoom: 1.1, duration: 300 }), 60);
    return () => clearTimeout(t);
  }, [model.empty, rf]);

  const match = useMemo(() => search(model, q), [model, q]);
  const lit = useMemo(() => (pick ? related(model, pick) : null), [model, pick]);
  // Si la búsqueda deja de encontrar lo que estaba abierto, se queda abierto igual: lo eligió la persona.
  const pickRow = useCallback((id: string) => setPick({ type: "mem", id }), []);

  const ctx: Ctx = useMemo(
    () => ({ model, lit, match, sel: pick?.type === "node" ? pick.id : null, selRow: pick?.type === "mem" ? pick.id : null, pickRow }),
    [model, lit, match, pick, pickRow]
  );

  // Las líneas del camino encendido van arriba y en el color de Estela; el resto se apaga.
  const edges: Edge[] = useMemo(() => {
    const on = lit?.nodes ?? match?.nodes ?? null;
    return base.edges.map((e) => {
      const hot = on ? on.has(e.source) && on.has(e.target) : false;
      const cls = [on ? (hot ? "is-on" : "is-dim") : "", e.animated ? "is-live" : ""].join(" ").trim();
      return { ...e, className: cls, zIndex: hot ? 1 : 0, animated: e.animated && (!on || hot) };
    });
  }, [base.edges, lit, match]);

  const close = useCallback(() => setPick(null), []);

  // Si el panel tapa lo que tocaste, el lienzo se corre lo justo para que se vea.
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!pick) return;
    const raf = requestAnimationFrame(() => {
      const box = stage.current;
      const side = box?.querySelector(".ef-side");
      const nodeId = pick.type === "mem" ? `kind:${model.mem.get(pick.id)?.kind}` : pick.id;
      const el = box?.querySelector(`.react-flow__node[data-id="${CSS.escape(nodeId)}"]`);
      const target = (pick.type === "mem" && el?.querySelector(".ef-row.is-sel")) || el;
      if (!box || !side || !target) return;
      const b = box.getBoundingClientRect(), sr = side.getBoundingClientRect(), r = target.getBoundingClientRect();
      const v = rf.getViewport();
      let dx = 0, dy = 0;
      if (phone) {
        if (r.bottom > sr.top - 12) dy = sr.top - 12 - r.bottom;
        if (r.top + dy < b.top + 104) dy = b.top + 104 - r.top;
      } else {
        if (r.right > sr.left - 24) dx = sr.left - 24 - r.right;
        if (r.left + dx < b.left + 24) dx = b.left + 24 - r.left;
      }
      if (dx || dy) void rf.setViewport({ ...v, x: v.x + dx, y: v.y + dy }, { duration: 250 });
    });
    return () => cancelAnimationFrame(raf);
  }, [pick, phone, rf, model]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pick) setPick(null);
      else if (document.activeElement instanceof HTMLInputElement && document.activeElement.classList.contains("ef-q__in")) setQ("");
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [pick]);

  // Se deja lugar arriba para la barra de herramientas (en el teléfono son dos filas).
  const fitOpts: FitViewOptions = useMemo(
    () => ({ padding: phone ? { top: "96px", bottom: "56px", left: "12px", right: "12px" } as const : { top: "64px", bottom: "28px", left: "36px", right: "36px" } as const, maxZoom: 1.1 }),
    [phone]
  );
  const fit = useCallback(() => void rf.fitView({ ...fitOpts, duration: 300 }), [rf, fitOpts]);

  const count = useMemo(() => Object.fromEntries(model.kinds.map((k) => [k.kind, k.mems.length])) as Record<Kind, number>, [model]);
  const hits = match?.count ?? 0;

  return (
    <FlowCtx.Provider value={ctx}>
      <div ref={stage} className={`ef-stage${pick ? " has-side" : ""}`}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          nodeTypes={nodeTypes}
          onNodeClick={(_, n) => {
            if (n.type === "label" || n.type === "empty") return;
            setPick((p) => (p?.type === "node" && p.id === n.id ? null : { type: "node", id: n.id }));
          }}
          onNodeDragStop={(_, n) => moved.current.add(n.id)}
          onPaneClick={close}
          fitView
          fitViewOptions={fitOpts}
          minZoom={0.15}
          maxZoom={2}
          nodesConnectable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          deleteKeyCode={null}
          proOptions={{ hideAttribution: true }}
          forceColorMode="dark"
          ariaLabelConfig={ARIA}
          aria-label="Lienzo del flujo"
        >
          <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
          <Controls position="bottom-left" showInteractive={false} fitViewOptions={{ ...fitOpts, duration: 300 }} className="ef-ctl" />
          {!phone && !model.empty && !pick && (
            <MiniMap
              position="bottom-right"
              className="ef-mini"
              pannable
              zoomable
              width={168}
              height={108}
              nodeBorderRadius={3}
              nodeClassName={(n) => `ef-mini__n ef-mini__n--${n.type}`}
            />
          )}
        </ReactFlow>

        {!model.empty && (
          <div className="ef-bar" role="toolbar" aria-label="Herramientas del lienzo">
            <label className="ef-q">
              <IcSearch size={14} />
              <input className="ef-q__in" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en el flujo" aria-label="Buscar en el flujo" />
              {match && <span className={`ef-bar__n${hits ? "" : " is-none"}`} role="status" aria-label={hits ? `${hits} ${hits === 1 ? "coincidencia" : "coincidencias"}` : "Nada coincide"}>{hits || "Nada"}</span>}
              {q && (
                <button type="button" onClick={() => setQ("")} aria-label="Borrar búsqueda"><IcClose size={14} /></button>
              )}
            </label>
            <div className="ef-chips" role="group" aria-label="Tipos de recuerdo">
              {model.kinds.map((k) => (
                <button
                  key={k.kind}
                  type="button"
                  className="ef-chip"
                  aria-pressed={!off.has(k.kind)}
                  onClick={() => setOff((o) => {
                    const n = new Set(o);
                    if (n.has(k.kind)) n.delete(k.kind);
                    else n.add(k.kind);
                    return n;
                  })}
                >
                  {KIND_LABEL[k.kind]}
                  <span>{count[k.kind]}</span>
                </button>
              ))}
            </div>
            <button type="button" className="ef-btn ef-bar__fit" onClick={fit}>Ajustar</button>
          </div>
        )}

        {pick && (
          <aside className="ef-side" aria-label="Detalle">
            <SidePanel m={model} pick={pick} onClose={close} onPick={setPick} />
          </aside>
        )}
      </div>
    </FlowCtx.Provider>
  );
}
