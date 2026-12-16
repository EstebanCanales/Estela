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
  source?: string;
  x?: number;
  y?: number;
  z?: number;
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

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

export default function GraphCanvas({
  data,
  lit,
  off,
  pick,
  onPick,
}: {
  data: { nodes: Node[]; links: Link[] };
  lit: Set<string> | null;
  off: Set<string>;
  pick: string | null;
  onPick: (n: Node | null) => void;
}) {
  const fg = useRef<ForceGraphMethods<Node, Link> | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const mats = useRef(new Map<string, { core: THREE.SpriteMaterial; dust: THREE.PointsMaterial; base: number }>());
  const fitted = useRef(false);
  // Encuadra todo y luego se acerca un poco: el grafo llena el marco.
  const fit = () => {
    const g = fg.current;
    if (!g || fitted.current) return;
    fitted.current = true;
    g.zoomToFit(700, 0);
    setTimeout(() => {
      const c = g.camera().position;
      g.cameraPosition({ x: c.x * 0.8, y: c.y * 0.8, z: c.z * 0.8 }, undefined, 900);
    }, 750);
  };
  const tex = useMemo(() => ({ glow: glowTexture(), dot: dotTexture() }), []);

  // Copia propia del grafo: la librería escribe posiciones dentro de los objetos.
  const graph = useMemo(() => ({ nodes: data.nodes.map((n) => ({ ...n })), links: data.links.map((l) => ({ ...l })) }), [data]);

  const degree = useMemo(() => {
    const d: Record<string, number> = {};
    for (const l of data.links) {
      const s = typeof l.source === "string" ? l.source : l.source.id;
      const t = typeof l.target === "string" ? l.target : l.target.id;
      d[s] = (d[s] || 0) + 1;
      d[t] = (d[t] || 0) + 1;
    }
    return d;
  }, [data]);

  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Escena: brillo suave, polvo de fondo, giro lento y fuerzas más abiertas.
  useEffect(() => {
    const g = fg.current;
    if (!g || !size.w) return;
    const scene = g.scene();
    if (scene.userData.estela) return;
    scene.userData.estela = true;

    const bloom = new UnrealBloomPass(new THREE.Vector2(size.w, size.h), 0.6, 0.32, 0.22);
    g.postProcessingComposer().addPass(bloom);

    const n = 2600;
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
    const dust = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.3, map: tex.dot, color: "#e5e4e2", transparent: true, opacity: 0.35, depthWrite: false, sizeAttenuation: false }));
    scene.add(dust);

    const c = g.controls() as { autoRotate?: boolean; autoRotateSpeed?: number; enableDamping?: boolean };
    c.autoRotate = true;
    c.autoRotateSpeed = 0.35;
    c.enableDamping = true;

    (g.d3Force("charge") as unknown as { strength: (v: number) => void })?.strength(-70);
    (g.d3Force("link") as unknown as { distance: (f: (l: Link) => number) => void })?.distance((l) => (l.type === "tema" ? 46 : l.type === "ia" ? 70 : 38));
    g.cameraPosition({ x: 0, y: 60, z: 520 });
    // Encuadre: cuando el grafo se acomoda, o a los tres segundos si tarda.
    const t = setTimeout(fit, 3000);
    return () => clearTimeout(t);
  }, [size.w, size.h, tex]);

  // Encender lo que coincide con la búsqueda o con el punto elegido; apagar lo demás.
  useEffect(() => {
    const near = new Set<string>();
    if (pick) {
      near.add(pick);
      for (const l of graph.links) {
        const s = typeof l.source === "string" ? l.source : l.source.id;
        const t = typeof l.target === "string" ? l.target : l.target.id;
        if (s === pick) near.add(t);
        if (t === pick) near.add(s);
      }
    }
    for (const n of graph.nodes) {
      const m = mats.current.get(n.id);
      if (!m) continue;
      const on = lit ? lit.has(n.id) : pick ? near.has(n.id) : true;
      const hot = n.id === hover || n.id === pick || (lit && lit.has(n.id));
      m.core.opacity = on ? (hot ? 1 : m.base) : 0.12;
      m.dust.opacity = on ? (hot ? 0.95 : 0.55) : 0.06;
    }
  }, [lit, pick, hover, graph]);

  // Al elegir un punto (en el grafo o en la lista), la cámara vuela hasta él.
  useEffect(() => {
    const g = fg.current;
    if (!g || !pick) return;
    const n = graph.nodes.find((x) => x.id === pick);
    if (!n || n.x === undefined) return;
    const cam = g.camera().position;
    const dir = new THREE.Vector3(cam.x - (n.x || 0), cam.y - (n.y || 0), cam.z - (n.z || 0)).normalize().multiplyScalar(n.type === "yo" ? 190 : 120);
    g.cameraPosition({ x: (n.x || 0) + dir.x, y: (n.y || 0) + dir.y, z: (n.z || 0) + dir.z }, { x: n.x || 0, y: n.y || 0, z: n.z || 0 }, 1000);
  }, [pick, graph]);

  const linkOn = (l: Link) => {
    const s = typeof l.source === "string" ? l.source : l.source.id;
    const t = typeof l.target === "string" ? l.target : l.target.id;
    if (lit) return lit.has(s) && lit.has(t);
    if (pick) return s === pick || t === pick;
    return true;
  };

  function nodeObject(n: Node) {
    const color = COLOR[n.type === "recuerdo" ? n.kind || "dato" : n.type];
    const big = n.type === "yo" ? 22 : n.type === "ia" ? 13 : n.type === "sesion" ? 8 : 7 + Math.min(7, (n.recalls || 0) * 1.4);
    const group = new THREE.Group();
    const core = new THREE.SpriteMaterial({ map: tex.glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: n.type === "recuerdo" ? 0.85 : 1 });
    const sprite = new THREE.Sprite(core);
    sprite.scale.set(big, big, 1);
    group.add(sprite);
    // Polvo alrededor de cada punto: más denso en lo que tiene más conexiones.
    const count = n.type === "yo" ? 420 : n.type === "ia" ? 180 : 40 + Math.min(140, (degree[n.id] || 0) * 22);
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
    mats.current.set(n.id, { core, dust, base: core.opacity });
    return group;
  }

  return (
    <div ref={box} className="eg-canvas">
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
          nodeLabel={(n) => `<div class="eg-tip"><i style="background:${COLOR[n.type === "recuerdo" ? n.kind || "dato" : n.type]}"></i>${n.label.replace(/</g, "&lt;")}</div>`}
          nodeVisibility={(n) => n.type !== "recuerdo" || !off.has(n.kind || "")}
          linkVisibility={(l) => {
            const s = l.source as Node, t = l.target as Node;
            return !(s.type === "recuerdo" && off.has(s.kind || "")) && !(t.type === "recuerdo" && off.has(t.kind || ""));
          }}
          linkColor={(l) => (linkOn(l) ? (l.type === "tema" ? "rgba(155,182,203,0.55)" : "rgba(229,228,226,0.32)") : "rgba(229,228,226,0.04)")}
          linkWidth={0}
          linkOpacity={0.5}
          linkDirectionalParticles={(l) => (linkOn(l) ? (l.type === "tema" ? 1 : 2) : 0)}
          linkDirectionalParticleWidth={1.1}
          linkDirectionalParticleSpeed={0.0045}
          linkDirectionalParticleColor={(l) => (l.type === "tema" ? "#9bb6cb" : "#e5e4e2")}
          enableNodeDrag={false}
          warmupTicks={60}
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
