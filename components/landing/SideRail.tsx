"use client";

import { useEffect, useState } from "react";

const LINKS = [
  ["inicio", "Inicio"],
  ["producto", "Producto"],
  ["como-funciona", "Capas"],
  ["funciones", "Funciones"],
  ["conectar", "Conectar"],
  ["privacidad", "Privacidad"],
] as const;

export default function SideRail() {
  const [on, setOn] = useState("inicio");
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setOn(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    LINKS.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);
  return (
    <nav className="gx-rail" aria-label="Secciones">
      {LINKS.map(([id, t], i) => (
        <a key={id} href={`#${id}`} data-on={on === id} title={t}>
          0{i + 1}
        </a>
      ))}
    </nav>
  );
}
