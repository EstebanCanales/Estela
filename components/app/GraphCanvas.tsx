"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import ForceGraph3D, { type ForceGraphMethods } from "react-force-graph-3d";
import * as THREE from "three";

export type Node = {
  id: string;
  type: "yo" | "ia" | "sesion" | "recuerdo";
  label: string;
  kind?: string;
  recalls?: number;
  at?: string;
  born?: string;
  source?: string;
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
};
export type Link = { source: string | Node; target: string | Node; type: "ia" | "sesion" | "tema" };

/** Colores de cada punto: casi todo gris; el color solo distingue, sin brillar. */
export const COLOR: Record<string, string> = {
  yo: "#ecebe9",
  ia: "#9bb6cb",
  sesion: "#5d5f64",
  dato: "#8a9197",
  preferencia: "#7f8b95",
  decision: "#938c80",
  proyecto: "#88827a",
  persona: "#8e8792",
};

/** Hacia dónde se juntan los recuerdos de cada tipo: cinco lóbulos alrededor del centro. */
const LOBE: Record<string, [number, number, number]> = {
  dato: [0, 120, 30],
  preferencia: [115, 35, -40],
  decision: [70, -100, 50],
  proyecto: [-75, -95, -45],
  persona: [-115, 40, 40],
};

const idOf = (v: string | Node) => (typeof v === "string" ? v : v.id);

function dotTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(16, 16, 14, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
}

/** Un nombre que flota bajo el punto, en letra mono y gris. */
function textSprite(text: string, color: string) {
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  const font = "400 44px ui-monospace, SFMono-Regular, Menlo, monospace";
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 16;
  c.width = w;
  c.height = 64;
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, 8, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.95 });
  const s = new THREE.Sprite(m);
  const h = 5.2;
  s.scale.set((h * w) / 64, h, 1);
  return s;
}


type Mats = { core: THREE.SpriteMaterial; label?: THREE.SpriteMaterial; color: string };

export default function GraphCanvas({
  data,
  lit,
  off,
  pick,
  onPick,
  until,
  mini = false,
}: {
  data: { nodes: Node[]; links: Link[] };
  lit: Set<string> | null;
  off?: Set<string>;
  pick?: string | null;
  onPick: (n: Node | null) => void;
  /** Línea de tiempo: solo se ve lo que existía hasta este momento (ms). */
  until?: number | null;
  /** Versión chica, sin nombres ni vuelo de cámara, para la página Memoria. */
  mini?: boolean;
}) {
  const fg = useRef<ForceGraphMethods<Node, Link> | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const mats = useRef(new Map<string, Mats>());
  const fitted = useRef(false);
  const tex = useMemo(() => ({ dot: dotTexture() }), []);

  // Copia propia del grafo: la librería escribe posiciones dentro de los objetos.
  const graph = useMemo(() => ({ nodes: data.nodes.map((n) => ({ ...n })), links: data.links.map((l) => ({ ...l })) }), [data]);

  const nbrs = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const l of data.links) {
      const s = idOf(l.source), t = idOf(l.target);
      if (!m.has(s)) m.set(s, new Set());
      if (!m.has(t)) m.set(t, new Set());
      m.get(s)!.add(t);
      m.get(t)!.add(s);
    }
    return m;
  }, [data]);

  const born = useMemo(() => {
    const b = new Map<string, number>();
    for (const n of data.nodes) if (n.born) b.set(n.id, Date.parse(n.born));
    return b;
  }, [data]);
  const alive = (id: string) => until == null || (born.get(id) ?? 0) <= until;

  // Encuadra todo y luego se acerca un poco: el grafo llena el marco.
  const fit = () => {
    const g = fg.current;
    if (!g || fitted.current) return;
    fitted.current = true;
    g.zoomToFit(700, 0);
    setTimeout(() => {
      const c = g.camera().position;
      const k = mini ? 0.62 : 0.8;
      g.cameraPosition({ x: c.x * k, y: c.y * k, z: c.z * k }, undefined, 900);
    }, 750);
  };

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Escena: sin brillo ni adornos; giro muy lento y lóbulos por tipo.
  useEffect(() => {
    const g = fg.current;
    if (!g || !size.w) return;
    const scene = g.scene();
    if (scene.userData.estela) return;
    scene.userData.estela = true;

    const c = g.controls() as { autoRotate?: boolean; autoRotateSpeed?: number; enableDamping?: boolean; enableZoom?: boolean };
    c.autoRotate = true;
    c.autoRotateSpeed = mini ? 0.35 : 0.18;
    c.enableDamping = true;
    if (mini) c.enableZoom = false;

    (g.d3Force("charge") as unknown as { strength: (v: number) => void })?.strength(-60);
    (g.d3Force("link") as unknown as { distance: (f: (l: Link) => number) => void; strength: (f: (l: Link) => number) => void })?.distance((l) => (l.type === "tema" ? 40 : l.type === "ia" ? 80 : 36));
    (g.d3Force("link") as unknown as { strength: (f: (l: Link) => number) => void })?.strength((l) => (l.type === "tema" ? 0.25 : 0.5));
    // Cada tipo de recuerdo se junta en su lóbulo; tú te quedas en el centro.
    let nodes: Node[] = [];
    const lobes = Object.assign((alpha: number) => {
      for (const nd of nodes) {
        const a = nd.type === "yo" ? [0, 0, 0] : nd.type === "recuerdo" ? LOBE[nd.kind || "dato"] : null;
        if (!a) continue;
        const k = (nd.type === "yo" ? 0.4 : 0.07) * alpha;
        nd.vx = (nd.vx || 0) + (a[0] - (nd.x || 0)) * k;
        nd.vy = (nd.vy || 0) + (a[1] - (nd.y || 0)) * k;
        nd.vz = (nd.vz || 0) + (a[2] - (nd.z || 0)) * k;
      }
    }, { initialize: (ns: Node[]) => { nodes = ns; } });
    g.d3Force("lobes", lobes as never);
    g.d3ReheatSimulation();
    g.cameraPosition({ x: 0, y: 60, z: 520 });

    const t = setTimeout(fit, 3000);
    return () => clearTimeout(t);
    // fit y mini no cambian durante la vida del grafo
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, tex]);

  // Encender lo que coincide con la búsqueda, con el punto elegido o con el que tocas; apagar lo demás.
  useEffect(() => {
    const focus = hover || pick;
    const near = focus ? new Set([focus, ...(nbrs.get(focus) || [])]) : null;
    for (const n of graph.nodes) {
      const m = mats.current.get(n.id);
      if (!m) continue;
      const on = lit ? lit.has(n.id) : near ? near.has(n.id) : true;
      const hot = n.id === hover || n.id === pick || (lit && lit.has(n.id));
      m.core.opacity = on ? 1 : 0.18;
      m.core.color.set(hot ? (n.type === "ia" ? "#9bb6cb" : "#ecebe9") : m.color);
      if (m.label) m.label.opacity = on ? 0.9 : 0.2;
    }
  }, [lit, pick, hover, graph, nbrs]);

  // Al elegir un punto (en el grafo o en la lista), la cámara vuela hasta él.
  useEffect(() => {
    const g = fg.current;
    if (!g || !pick || mini) return;
    const n = graph.nodes.find((x) => x.id === pick);
    if (!n || n.x === undefined) return;
    const cam = g.camera().position;
    const dir = new THREE.Vector3(cam.x - (n.x || 0), cam.y - (n.y || 0), cam.z - (n.z || 0)).normalize().multiplyScalar(n.type === "yo" ? 190 : 120);
    g.cameraPosition({ x: (n.x || 0) + dir.x, y: (n.y || 0) + dir.y, z: (n.z || 0) + dir.z }, { x: n.x || 0, y: n.y || 0, z: n.z || 0 }, 1000);
  }, [pick, graph, mini]);

  const linkOn = (l: Link) => {
    const s = idOf(l.source), t = idOf(l.target);
    if (lit) return lit.has(s) && lit.has(t);
    const focus = hover || pick;
    if (focus) return s === focus || t === focus;
    return true;
  };

  function nodeObject(n: Node) {
    const color = COLOR[n.type === "recuerdo" ? n.kind || "dato" : n.type];
    const size = n.type === "yo" ? 7 : n.type === "ia" ? 4.6 : n.type === "sesion" ? 2.4 : 2.6 + Math.min(2.4, (n.recalls || 0) * 0.5);
    const group = new THREE.Group();
    const core = new THREE.SpriteMaterial({ map: tex.dot, color, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(core);
    sprite.scale.set(size, size, 1);
    group.add(sprite);
    let label: THREE.SpriteMaterial | undefined;
    if (!mini && (n.type === "yo" || n.type === "ia")) {
      const s = textSprite(n.type === "yo" ? "tú" : n.label.toLowerCase(), n.type === "yo" ? "#c9c8c6" : "#8a8c91");
      s.position.set(0, -(size * 0.5 + 4.5), 0);
      label = s.material;
      group.add(s);
    }
    mats.current.set(n.id, { core, label, color });
    return group;
  }

  return (
    <div ref={box} className={`eg-canvas${mini ? " eg-canvas--mini" : ""}`}>
      {size.w > 0 && (
        <ForceGraph3D<Node, Link>
          ref={fg}
          graphData={graph}
          width={size.w}
          height={size.h}
          backgroundColor={mini ? "#171717" : "#121212"}
          showNavInfo={false}
          controlType="orbit"
          nodeThreeObject={nodeObject}
          nodeLabel={(n) => (mini && n.type !== "recuerdo" ? "" : `<div class="eg-tip"><i style="background:${COLOR[n.type === "recuerdo" ? n.kind || "dato" : n.type]}"></i>${n.label.replace(/</g, "&lt;")}</div>`)}
          nodeVisibility={(n) => alive(n.id) && (n.type !== "recuerdo" || !off?.has(n.kind || ""))}
          linkVisibility={(l) => {
            const s = l.source as Node, t = l.target as Node;
            if (!alive(s.id) || !alive(t.id)) return false;
            return !(s.type === "recuerdo" && off?.has(s.kind || "")) && !(t.type === "recuerdo" && off?.has(t.kind || ""));
          }}
          linkColor={(l) => (linkOn(l) ? ((hover || pick || lit) ? "rgba(236,235,233,0.45)" : "rgba(236,235,233,0.13)") : "rgba(236,235,233,0.03)")}
          linkWidth={0}
          linkOpacity={1}
          enableNodeDrag={false}
          warmupTicks={80}
          cooldownTicks={160}
          onNodeHover={(n) => {
            setHover(n?.id ?? null);
            if (box.current) box.current.style.cursor = n ? "pointer" : "grab";
          }}
          onNodeClick={(n) => onPick(n)}
          onBackgroundClick={() => onPick(null)}
          onEngineStop={fit}
        />
      )}
    </div>
  );
}
