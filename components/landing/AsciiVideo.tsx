"use client";

import { useEffect, useRef } from "react";

/**
 * Pasa un video real por un filtro de puntos en tiempo real (WebGL).
 * La pantalla se divide en celdas chicas; cada celda toma el brillo del
 * video en ese punto y dibuja un punto cuyo tamaño sigue ese brillo,
 * en unos pocos niveles fijos, como los caracteres de una rampa ASCII.
 */

type Props = {
  /** Rutas del video, en orden de preferencia (webm, mp4). */
  sources?: string[];
  /** Imagen fija en lugar de video (se mueve apenas, para que respire). */
  image?: string;
  /** Lado de cada celda en px de CSS. */
  cell?: number;
  /** Lado de la celda en pantallas chicas. */
  cellMobile?: number;
  /** Centro x, centro y y alto del video, en fracciones de la pantalla. */
  box?: [number, number, number];
  /** Lo mismo en pantallas chicas. */
  boxMobile?: [number, number, number];
  /** Punto del video (0 a 1) que queda en el centro del cuadro; ignora el centro de box. */
  focus?: [number, number];
  /** Voltear el video en horizontal. */
  mirror?: boolean;
  /** Brillo mínimo y máximo del video que se toma (contraste). */
  levels?: [number, number];
  className?: string;
  /** Opacidad general de los puntos. */
  intensity?: number;
  /** Seguir el puntero con una lupa que agranda los puntos. */
  interactive?: boolean;
};

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform sampler2D uVideo;
uniform vec2 uRes;      // px del canvas
uniform float uCell;    // px de cada celda
uniform vec2 uVid;      // tamaño del video
uniform vec3 uBox;
uniform vec2 uFocus;     // punto del video que va al centro (si x >= 0)
uniform float uMirror;
uniform vec2 uLevels;
uniform vec3 uMouse;    // x, y en px, fuerza
uniform float uTime;
uniform float uReveal;
uniform float uIntensity;
uniform float uDpr;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

vec2 videoUV(vec2 px) {
  float h = uRes.y * uBox.z;
  vec2 size = vec2(h * uVid.x / uVid.y, h);
  vec2 uv = uFocus.x >= 0.0 ? (px - uRes * 0.5) / size + uFocus : (px - (uBox.xy * uRes - size * 0.5)) / size;
  return uMirror > 0.5 ? vec2(1.0 - uv.x, uv.y) : uv;
}

float edgeFade(vec2 uv) {
  return smoothstep(0.0, 0.12, uv.x) * smoothstep(1.0, 0.88, uv.x)
       * smoothstep(0.0, 0.10, uv.y) * smoothstep(1.0, 0.90, uv.y);
}

void main() {
  vec2 frag = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(frag / uCell);
  vec2 c = (cell + 0.5) * uCell;

  vec2 uv = videoUV(c);
  vec2 d = vec2(uCell) / (uRes.y * uBox.z * vec2(uVid.x / uVid.y, 1.0)) * 0.3;
  vec3 col = texture2D(uVideo, uv).rgb * 0.4
           + texture2D(uVideo, uv + vec2(-d.x, -d.y)).rgb * 0.15
           + texture2D(uVideo, uv + vec2( d.x, -d.y)).rgb * 0.15
           + texture2D(uVideo, uv + vec2(-d.x,  d.y)).rgb * 0.15
           + texture2D(uVideo, uv + vec2( d.x,  d.y)).rgb * 0.15;
  float lum = dot(col, vec3(0.3, 0.59, 0.11));
  float v = smoothstep(uLevels.x, uLevels.y, lum) * edgeFade(uv);

  // Lupa del puntero: los puntos cerca crecen
  float md = distance(c, uMouse.xy);
  float lens = smoothstep(200.0 * uDpr, 0.0, md) * uMouse.z;
  v = clamp(v + lens * 0.25 * (0.3 + v), 0.0, 1.0);

  // Aparición por celdas
  float h = hash(cell);
  if (h > uReveal * 1.15) { gl_FragColor = vec4(0.0); return; }

  // Unas pocas celdas titilan, como datos que se escriben
  v = max(v, step(0.997, hash(cell + floor(uTime * 8.0))) * 0.4 * step(0.04, v));

  // Seis densidades fijas, como una rampa de caracteres
  float lvl = floor(v * 6.0 + 0.15);
  if (lvl < 1.0) {
    // Polvo muy tenue en el fondo
    float dust = step(0.985, hash(cell * 1.37));
    if (dust < 0.5) { gl_FragColor = vec4(0.0); return; }
    lvl = 0.6;
  }
  float r = uCell * mix(0.07, 0.5, min(lvl, 6.0) / 6.0);
  float dist = distance(frag, c);
  float a = smoothstep(r + 0.6, r - 0.6, dist);
  if (a <= 0.0) { gl_FragColor = vec4(0.0); return; }

  vec3 slate = vec3(0.325, 0.408, 0.471);
  vec3 slateHi = vec3(0.49, 0.576, 0.639);
  vec3 alab = vec3(0.898, 0.894, 0.886);
  float t = lvl / 6.0;
  vec3 tint = t < 0.4 ? mix(slate, slateHi, t / 0.4) : mix(slateHi, alab, clamp((t - 0.4) / 0.45, 0.0, 1.0));
  tint = mix(tint, vec3(1.0), lens * 0.3);
  float alpha = a * uIntensity * mix(0.55, 1.0, t);
  gl_FragColor = vec4(tint * alpha, alpha);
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

export default function AsciiVideo({
  sources = [],
  image,
  cell = 5,
  cellMobile = 4,
  box = [0.5, 0.5, 1.1],
  boxMobile,
  mirror = false,
  focus,
  levels = [0.05, 0.6],
  className,
  intensity = 1,
  interactive = true,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const vid = video.current;
    let img: HTMLImageElement | null = null;
    let imgReady = false;
    let upload = false;
    if (image) {
      img = new Image();
      img.decoding = "async";
      img.onload = () => { imgReady = true; upload = true; };
      img.src = image;
    }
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
    const uRes = U("uRes"), uCell = U("uCell"), uVid = U("uVid"), uBox = U("uBox"),
      uMouse = U("uMouse"), uTime = U("uTime"), uReveal = U("uReveal"), uDpr = U("uDpr");

    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.uniform1i(U("uVideo"), 0);
    gl.uniform1f(U("uMirror"), mirror ? 1 : 0);
    gl.uniform2f(U("uFocus"), focus ? focus[0] : -1, focus ? focus[1] : -1);
    gl.uniform2f(U("uLevels"), levels[0], levels[1]);
    gl.uniform1f(U("uIntensity"), intensity);
    gl.uniform2f(uVid, 16, 9);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = host.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      const small = r.width < 700;
      const b = small && boxMobile ? boxMobile : box;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.uniform2f(uRes, cv.width, cv.height);
      gl.uniform1f(uCell, Math.round((small ? cellMobile : cell) * dpr));
      gl.uniform3f(uBox, b[0], b[1], b[2]);
      gl.uniform1f(uDpr, dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const mouse = { x: -9999, y: -9999, z: 0, tz: 0 };
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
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
    const play = () => vid?.play().catch(() => {});
    if (vid) {
      vid.muted = true;
      if (reduce) vid.addEventListener("loadeddata", () => { vid.currentTime = 2.5; }, { once: true });
    }

    let visible = false;
    let t0 = -1;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && t0 < 0) t0 = performance.now();
      if (vid && !reduce) {
        if (visible) play();
        else vid.pause();
      }
    }, { rootMargin: "120px" });
    io.observe(host);

    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || t0 < 0) return;
      const t = (performance.now() - t0) / 1000;
      if (img && imgReady) {
        if (upload) {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.uniform2f(uVid, img.naturalWidth, img.naturalHeight);
          upload = false;
        }
        if (!reduce) {
          const b = host.clientWidth < 700 && boxMobile ? boxMobile : box;
          gl.uniform3f(uBox, b[0] + Math.sin(t * 0.21) * 0.012, b[1] + Math.sin(t * 0.33) * 0.018, b[2] * (1 + Math.sin(t * 0.17) * 0.015));
        }
      } else if (vid && vid.readyState >= 2) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, vid);
        gl.uniform2f(uVid, vid.videoWidth, vid.videoHeight);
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
    // Las cajas y niveles son constantes por instancia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cell, cellMobile, intensity, interactive, mirror, image]);

  return (
    <div ref={wrap} className={className} aria-hidden="true">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      {sources.length > 0 && (
        <video ref={video} muted loop playsInline preload="metadata" className="hidden">
          {sources.map((s) => (
            <source key={s} src={s} type={s.endsWith(".webm") ? "video/webm" : "video/mp4"} />
          ))}
        </video>
      )}
    </div>
  );
}
