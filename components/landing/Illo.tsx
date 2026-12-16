"use client";

import { useEffect, useRef } from "react";

/**
 * Ilustración isométrica de Illos (https://illos.dev, licencia en public/illos/LICENSE.md).
 * El SVG se carga cuando se acerca a la pantalla y se pega en línea, para que tome
 * los colores de la página. Se repite mientras se ve y se pausa fuera de pantalla.
 */
export default function Illo({ name, label, className = "", base = "illos/" }: { name: string; label: string; className?: string; base?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let svg = "";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    let dur = 4;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const play = () => {
      if (!svg || !visible) return;
      el.innerHTML = svg;
      el.style.setProperty("--illos-play", "running");
      clearTimeout(timer);
      if (!calm) timer = setTimeout(play, (dur + 2.2) * 1000);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (!visible) {
          clearTimeout(timer);
          el.style.setProperty("--illos-play", "paused");
          return;
        }
        if (svg) return play();
        fetch(`${base}${name}.svg`)
          .then((r) => (r.ok ? r.text() : ""))
          .then((t) => {
            if (!t) return;
            svg = t.replace(/<!--[\s\S]*?-->/g, "").replace(/ width="720" height="460"/, "");
            const d = [...svg.matchAll(/animation:li-[\w-]+ ([\d.]+)s/g)].map((m) => parseFloat(m[1]));
            if (d.length) dur = Math.max(...d);
            play();
          })
          .catch(() => {});
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [name, base]);

  return <div ref={ref} role="img" aria-label={label} className={`gx-illo ${className}`} />;
}
