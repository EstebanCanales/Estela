"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import ForceGraph3D, { type ForceGraphMethods } from "react-force-graph-3d";
import * as THREE from "three";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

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

/** Colores de cada punto: la paleta de Estela, apagada; el color solo distingue. */
export const COLOR: Record<string, string> = {
  yo: "#f2f1ef",
  ia: "#9bb6cb",
  sesion: "#8f949b",
  dato: "#d3dde5",
  preferencia: "#a9bfcf",
  decision: "#cbbfa9",
  proyecto: "#b3aa9d",
  persona: "#c2b4c6",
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

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.12, "rgba(255,255,255,.9)");
  r.addColorStop(0.3, "rgba(255,255,255,.25)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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
  const font = "600 44px ui-monospace, SFMono-Regular, Menlo, monospace";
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
  const h = 6.4;
  s.scale.set((h * w) / 64, h, 1);
  return s;
}

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

type Mats = { core: THREE.SpriteMaterial; dust: THREE.PointsMaterial; sprite: THREE.Sprite; size: number; base: number; phase: number; label?: THREE.SpriteMaterial };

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
  const tex = useMemo(() => ({ glow: glowTexture(), dot: dotTexture() }), []);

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

  // Escena: brillo suave, polvo de fondo, giro lento, lóbulos por tipo y puntos que respiran.
  useEffect(() => {
    const g = fg.current;
    if (!g || !size.w) return;
    const scene = g.scene();
    if (scene.userData.estela) return;
    scene.userData.estela = true;

    g.postProcessingComposer().addPass(new UnrealBloomPass(new THREE.Vector2(size.w, size.h), mini ? 0.5 : 0.6, 0.32, 0.22));

    const n = mini ? 900 : 2600;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 260 + Math.random() * 520;
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.6;
      pos[i * 3 + 2] = r * Math.cos(ph);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.3, map: tex.dot, color: "#e5e4e2", transparent: true, opacity: 0.35, depthWrite: false, sizeAttenuation: false })));

    const c = g.controls() as { autoRotate?: boolean; autoRotateSpeed?: number; enableDamping?: boolean; enableZoom?: boolean };
    c.autoRotate = true;
    c.autoRotateSpeed = mini ? 0.6 : 0.35;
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

    let raf = 0;
    const breathe = (t: number) => {
      for (const m of mats.current.values()) {
        const s = m.size * (1 + Math.sin(t * 0.0016 + m.phase) * 0.09);
        m.sprite.scale.set(s, s, 1);
      }
      raf = requestAnimationFrame(breathe);
    };
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) raf = requestAnimationFrame(breathe);
    const t = setTimeout(fit, 3000);
    return () => {
      clearTimeout(t);
      cancelAnimationFrame(raf);
    };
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
      m.core.opacity = on ? (hot ? 1 : m.base) : 0.1;
      m.dust.opacity = on ? (hot ? 0.95 : 0.55) : 0.05;
      if (m.label) m.label.opacity = on ? 0.85 : 0.15;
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
    const size = n.type === "yo" ? 22 : n.type === "ia" ? 13 : n.type === "sesion" ? 8 : 7 + Math.min(7, (n.recalls || 0) * 1.4);
    const group = new THREE.Group();
    const core = new THREE.SpriteMaterial({ map: tex.glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: n.type === "recuerdo" ? 0.85 : 1 });
    const sprite = new THREE.Sprite(core);
    sprite.scale.set(size, size, 1);
    group.add(sprite);
    // Polvo alrededor de cada punto: más denso en lo que tiene más conexiones.
    const deg = nbrs.get(n.id)?.size || 0;
    const count = n.type === "yo" ? 420 : n.type === "ia" ? 180 : 40 + Math.min(140, deg * 22);
    const spread = n.type === "yo" ? 16 : n.type === "ia" ? 10 : 6.5;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = gauss() * spread;
      pos[i * 3 + 1] = gauss() * spread;
      pos[i * 3 + 2] = gauss() * spread;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const dust = new THREE.PointsMaterial({ size: 0.9, map: tex.dot, color, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
    group.add(new THREE.Points(geo, dust));
    let label: THREE.SpriteMaterial | undefined;
    if (!mini && (n.type === "yo" || n.type === "ia")) {
      const s = textSprite(n.type === "yo" ? "TÚ" : n.label.toUpperCase(), n.type === "yo" ? "#ecebe9" : "#a3a4a8");
      s.position.set(0, -(size * 0.62 + 4), 0);
      label = s.material;
      group.add(s);
    }
    mats.current.set(n.id, { core, dust, sprite, size, base: core.opacity, phase: Math.random() * 6.28, label });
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
          // Con el brillo activo, el color de fondo se aclara una vez más al salir;
          // este casi negro termina viéndose como el fondo de la app (#0b0b0c).
          backgroundColor="#010101"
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
          linkColor={(l) => (linkOn(l) ? (l.type === "tema" ? "rgba(155,182,203,0.55)" : "rgba(229,228,226,0.3)") : "rgba(229,228,226,0.035)")}
          linkWidth={0}
          linkOpacity={0.5}
          linkCurvature={(l) => (l.type === "tema" ? 0.22 : 0.06)}
          linkCurveRotation={(l) => { const s = idOf(l.source) + idOf(l.target); return (s.charCodeAt(s.length - 1) % 6) * 0.5; }}
          linkDirectionalParticles={(l) => (linkOn(l) ? (l.type === "tema" ? 1 : 2) : 0)}
          linkDirectionalParticleWidth={1.1}
          linkDirectionalParticleSpeed={0.0045}
          linkDirectionalParticleColor={(l) => (l.type === "tema" ? "#9bb6cb" : "#e5e4e2")}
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
