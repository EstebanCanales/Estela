"use client";
import { Kbd } from "@/components/ui/kbd";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, KIND_LABEL, type Memory } from "./api";
import { IcActivity, IcConnect, IcEnter, IcFlow, IcMemory, IcSearch, IcSessions, IcShield } from "./icons";

type Item = { id: string; label: string; hint: string; go: string; kind?: Memory["kind"]; icon?: (p: { size?: number }) => React.ReactNode };
const PAGES: Item[] = [
  { id: "p0", label: "Flujo", hint: "", go: "/app", icon: IcFlow },
  { id: "p1", label: "Memoria", hint: "", go: "/app/memoria", icon: IcMemory },
  { id: "p2", label: "Guardar una sesión", hint: "", go: "/app/sesiones?nueva=1", icon: IcSessions },
  { id: "p3", label: "Actividad", hint: "", go: "/app/actividad", icon: IcActivity },
  { id: "p4", label: "Conectar una IA", hint: "", go: "/app/conectar", icon: IcConnect },
  { id: "p5", label: "Exportar o borrar tu memoria", hint: "", go: "/app/tu-memoria", icon: IcShield },
];

/** Buscador rápido: ⌘K o Ctrl+K. Mira la memoria sin contar la búsqueda como consulta. */
export default function Palette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Item[]>([]);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const show = () => {
      setQ("");
      setHits([]);
      setSel(0);
      setOpen(true);
    };
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("estela:buscar", show);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("estela:buscar", show);
    };
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 20);
  }, [open]);

  useEffect(() => {
    if (!q.trim()) return;
    const t = setTimeout(async () => {
      const r = await api<{ memories: { id: string; text: string; kind: Memory["kind"] }[] }>(`/api/v1/recall?peek=1&limit=6&q=${encodeURIComponent(q)}`).catch(() => ({ memories: [] }));
      setHits(r.memories.map((m) => ({ id: m.id, label: m.text, hint: KIND_LABEL[m.kind], kind: m.kind, go: `/app/memoria?m=${m.id}` })));
      setSel(0);
    }, 160);
    return () => clearTimeout(t);
  }, [q]);

  if (!open) return null;
  const found = q.trim() ? hits : [];
  const pages = PAGES.filter((p) => !q.trim() || p.label.toLowerCase().includes(q.toLowerCase()));
  const items = [...found, ...pages];
  const go = (it?: Item) => {
    if (!it) return;
    setOpen(false);
    router.push(it.go);
  };

  return (
    <div className="ea-pal" role="dialog" aria-modal="true" aria-label="Buscar en tu memoria" onMouseDown={() => setOpen(false)}>
      <div className="ea-pal__box" onMouseDown={(e) => e.stopPropagation()}>
        <label className="ea-pal__bar">
          <IcSearch />
          <input
            ref={input}
            className="ea-pal__in"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pregunta algo, o busca una página"
            aria-label="Buscar"
            aria-activedescendant={items[sel] ? `pal-${items[sel].id}` : undefined}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, items.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              if (e.key === "Enter") go(items[sel]);
            }}
          />
          <Kbd keys="esc" />
        </label>
        <div className="ea-pal__list" role="listbox" aria-label="Resultados">
          {found.length > 0 && <div className="ea-pal__group">Recuerdos</div>}
          {items.map((it, i) => (
            <div key={it.id}>
              {i === found.length && <div className="ea-pal__group">Páginas</div>}
              <button id={`pal-${it.id}`} className="ea-pal__it" role="option" aria-selected={i === sel} onMouseEnter={() => setSel(i)} onClick={() => go(it)}>
                <span className="ea-pal__ic">{it.icon ? <it.icon /> : <span className={`ea-dot ea-dot--${it.kind}`} />}</span>
                <span className="ea-pal__label">{it.label}</span>
                {it.hint && <small>{it.hint}</small>}
                <span className="ea-pal__go"><IcEnter size={14} /></span>
              </button>
            </div>
          ))}
          {q.trim() && items.length === 0 && <p className="ea-pal__none">Nada en tu memoria responde a eso.</p>}
        </div>
        <div className="ea-pal__foot"><span><Kbd keys="up" /><Kbd keys="down" /> moverte</span><span><Kbd keys="enter" /> abrir</span></div>
      </div>
    </div>
  );
}
