"use client";

import { useEffect, useRef } from "react";

/**
 * Pasa un video real por un filtro ASCII en tiempo real (WebGL).
 * Cada celda de la pantalla toma el brillo del video en ese punto y
 * dibuja el carácter que le corresponde en la rampa.
 */

const RAMP = " .·:-=+*o#%@";
// Caracteres de borde: | / - \ (se eligen según la dirección del contorno)
const EDGES = "|/-\\";
const GLYPHS = RAMP + EDGES;

type Props = {
  /** Rutas del video, en orden de preferencia (webm, mp4). */
  sources: string[];
  /** Ancho de cada celda en px de CSS. */
  cell?: number;
  /** Ancho de celda en pantallas chicas. */
  cellMobile?: number;
  /** Centro x, centro y y alto del video, en fracciones de la pantalla. */
  box?: [number, number, number];
  /** Lo mismo en pantallas chicas. */
  boxMobile?: [number, number, number];
  className?: string;
  /** Opacidad general de los caracteres. */
  intensity?: number;
  /** Seguir el puntero con una lupa que aviva los caracteres. */
  interactive?: boolean;
};

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
uniform sampler2D uVideo;
uniform sampler2D uAtlas;
uniform vec2 uRes;       // px del canvas
uniform vec2 uCell;      // px de cada celda
uniform vec2 uVid;       // tamaño del video
uniform float uCount;    // caracteres en la rampa
uniform float uTotal;    // rampa + bordes
uniform vec3 uBox;
uniform vec3 uMouse;     // x, y en px, fuerza
uniform float uTime;
uniform float uReveal;   // 0..1 al cargar
uniform float uIntensity;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

// Dónde cae el video en pantalla: centro (x, y) y alto, en fracciones.
vec2 videoUV(vec2 px) {
  float h = uRes.y * uBox.z;
  vec2 size = vec2(h * uVid.x / uVid.y, h);
  vec2 uv = (px - (uBox.xy * uRes - size * 0.5)) / size;
  return vec2(1.0 - uv.x, uv.y); // espejo
}

float edgeFade(vec2 uv) {
  return smoothstep(0.0, 0.14, uv.x) * smoothstep(1.0, 0.86, uv.x)
       * smoothstep(0.0, 0.10, uv.y) * smoothstep(1.0, 0.90, uv.y);
}

float tone(vec3 c) {
  // La flor (roja) se lleva el brillo, con su propio sombreado;
  // hojas y fondo quedan tenues.
  float lum = dot(c, vec3(0.3, 0.59, 0.11));
  float f = smoothstep(0.22, 0.95, c.r * 1.3 - c.g * 0.9 - c.b * 0.2);
  float flower = f * (0.42 + 0.85 * lum);
  return clamp(max(flower, lum * 0.34), 0.0, 1.0);
}

float toneAt(vec2 cell) {
  vec2 uv = videoUV((cell + 0.5) * uCell);
  return tone(texture2D(uVideo, uv).rgb) * edgeFade(uv);
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(frag / uCell);
  vec2 inCell = fract(frag / uCell);
  vec2 uv = videoUV((cell + 0.5) * uCell);
  vec2 d = uCell / (uRes.y * uBox.z * vec2(uVid.x / uVid.y, 1.0)) * 0.25;
  vec3 c = texture2D(uVideo, uv + vec2(-d.x, -d.y)).rgb
         + texture2D(uVideo, uv + vec2( d.x, -d.y)).rgb
         + texture2D(uVideo, uv + vec2(-d.x,  d.y)).rgb
         + texture2D(uVideo, uv + vec2( d.x,  d.y)).rgb;
  float v = tone(c * 0.25) * edgeFade(uv);

  // Lupa del puntero
  float md = distance((cell + 0.5) * uCell, uMouse.xy);
  float lens = smoothstep(220.0, 0.0, md) * uMouse.z;
  v = clamp(v + lens * 0.22 * (0.4 + v), 0.0, 1.0);

  // Aparición: cada celda entra en un momento distinto
  float h = hash(cell);
  float on = step(h, uReveal * 1.15);
  // Algunas celdas parpadean como datos que se escriben
  float flick = step(0.996, hash(cell + floor(uTime * 9.0)));
  v = max(v, flick * 0.35 * step(0.05, v));

  if (v < 0.07 || on < 0.5) { gl_FragColor = vec4(0.0); return; }

  float idx = min(uCount - 1.0, floor(v * uCount));

  // Contornos: donde el brillo cambia fuerte, se dibuja la línea del borde
  float gx = toneAt(cell + vec2(1.0, 0.0)) - toneAt(cell - vec2(1.0, 0.0));
  float gy = toneAt(cell + vec2(0.0, 1.0)) - toneAt(cell - vec2(0.0, 1.0));
  float mag = length(vec2(gx, gy));
  if (mag > 0.22 && v > 0.12) {
    float th = atan(gy, gx);
    if (th < 0.0) th += 3.14159265;
    // 0 vertical, 1 diagonal que sube, 2 horizontal, 3 diagonal que baja
    float e = mod(floor(th / 0.7853982 + 0.5), 4.0);
    idx = uCount + e;
    v = max(v, 0.6);
  }
  vec2 auv = vec2((idx + inCell.x) / uTotal, inCell.y);
  float a = texture2D(uAtlas, auv).a;

  vec3 slate = vec3(0.325, 0.408, 0.471);
  vec3 slateHi = vec3(0.49, 0.576, 0.639);
  vec3 alab = vec3(0.898, 0.894, 0.886);
  vec3 col = v < 0.3 ? mix(slate, slateHi, v / 0.3) : mix(slateHi, alab, clamp((v - 0.3) / 0.35, 0.0, 1.0));
  col = mix(col, vec3(1.0), lens * 0.35);
  gl_FragColor = vec4(col * a * uIntensity, a * uIntensity);
}
`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function buildAtlas(cw: number, ch: number, font: string) {
  const c = document.createElement("canvas");
  c.width = cw * GLYPHS.length;
  c.height = ch;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fff";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `${Math.round(ch * 0.78)}px ${font}`;
  for (let i = 0; i < GLYPHS.length; i++) x.fillText(GLYPHS[i], i * cw + cw / 2, ch / 2 + ch * 0.04);
  return c;
}

export default function AsciiVideo({
  sources,
  cell = 7,
  cellMobile = 5,
  box = [0.5, 0.5, 1.1],
  boxMobile,
  className,
  intensity = 1,
  interactive = true,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const vid = video.current!;
    const host = wrap.current!;
    const gl = cv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = U("uRes"), uCell = U("uCell"), uVid = U("uVid"), uCount = U("uCount"), uTotal = U("uTotal"),
      uBox = U("uBox"), uMouse = U("uMouse"), uTime = U("uTime"), uReveal = U("uReveal"),
      uIntensity = U("uIntensity");

    const mkTex = (unit: number) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return t;
    };
    const vTex = mkTex(0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    const aTex = mkTex(1);
    gl.uniform1i(U("uVideo"), 0);
    gl.uniform1i(U("uAtlas"), 1);
    gl.uniform1f(uCount, RAMP.length);
    gl.uniform1f(uTotal, GLYPHS.length);
    gl.uniform1f(uIntensity, intensity);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const mono = getComputedStyle(host).getPropertyValue("--mono") || "monospace";
    let cw = 0, ch = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = host.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      const small = r.width < 700;
      const css = small ? cellMobile : cell;
      const b = small && boxMobile ? boxMobile : box;
      gl.uniform3f(uBox, b[0], b[1], b[2]);
      cw = Math.round(css * dpr);
      ch = Math.round(css * 1.7 * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform2f(uCell, cw, ch);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, aTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildAtlas(cw, ch, mono));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    document.fonts?.ready.then(resize).catch(() => {});

    const mouse = { x: -9999, y: -9999, z: 0, tz: 0 };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const dpr = cv.width / r.width;
      mouse.x = (e.clientX - r.left) * dpr;
      mouse.y = (e.clientY - r.top) * dpr;
      mouse.tz = e.clientY >= r.top && e.clientY <= r.bottom ? 1 : 0;
    };
    const onLeave = () => (mouse.tz = 0);
    if (interactive) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    vid.muted = true;
    const play = () => vid.play().catch(() => {});
    if (reduce) {
      vid.addEventListener("loadeddata", () => { vid.currentTime = 6.5; }, { once: true });
    } else play();

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!reduce) (visible ? play() : vid.pause());
    });
    io.observe(host);

    const t0 = performance.now();
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible) return;
      const t = (performance.now() - t0) / 1000;
      if (vid.readyState >= 2) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, vTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
        gl.uniform2f(uVid, vid.videoWidth, vid.videoHeight);
      } else {
        gl.uniform2f(uVid, 16, 9);
      }
      mouse.z += (mouse.tz - mouse.z) * 0.08;
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.z);
      gl.uniform1f(uTime, t);
      gl.uniform1f(uReveal, reduce ? 1 : Math.min(1, t / 1.6));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cell, cellMobile, intensity, interactive]);

  return (
    <div ref={wrap} className={className} aria-hidden="true">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <video ref={video} muted loop playsInline autoPlay preload="auto" className="hidden">
        {sources.map((s) => (
          <source key={s} src={s} type={s.endsWith(".webm") ? "video/webm" : "video/mp4"} />
        ))}
      </video>
    </div>
  );
}
