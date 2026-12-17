"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/landing/Logo";
import { Tooltip } from "@/components/ui/tooltip";
import { useStats } from "./bits";
import { plural } from "./api";
import { IcActivity, IcConnect, IcFlow, IcLogout, IcMemory, IcSessions, IcShield } from "./icons";

// unit: qué cuenta el número del aviso. En Actividad el número son las consultas de tus IAs, no los movimientos.
const NAV = [
  { href: "/app", label: "Flujo", icon: IcFlow },
  { href: "/app/memoria", label: "Memoria", count: "memories", unit: ["recuerdo", "recuerdos"], icon: IcMemory },
  { href: "/app/sesiones", label: "Sesiones", count: "sessions", unit: ["sesión", "sesiones"], icon: IcSessions },
  { href: "/app/actividad", label: "Actividad", count: "recalls", unit: ["consulta", "consultas"], icon: IcActivity },
  { href: "/app/conectar", label: "Conectar", count: "keys", unit: ["llave", "llaves"], icon: IcConnect },
] as const;

/** La cuenta: el avatar abre un menú con Tu memoria y Cerrar sesión. En compu vive al pie del riel; en el teléfono, arriba. */
export function Me({ name, email, className = "" }: { name: string; email: string; className?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  // Al cambiar de página, el menú se cierra.
  const [at, setAt] = useState(path);
  if (at !== path) {
    setAt(path);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);
  async function out() {
    if (busy) return;
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).then((r) => r.text()).catch(() => {});
    // Navegación completa: la portada carga sus videos con rutas relativas y no debe quedar nada de la app en memoria.
    window.location.assign("/");
  }
  return (
    <div className={`ea-me ${className}`} ref={box}>
      <button type="button" className="ea-me__btn" aria-haspopup="menu" aria-expanded={open} aria-label="Tu cuenta" title={email} onClick={() => setOpen(!open)}>
        {name.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div className="ea-me__menu" role="menu" aria-label="Tu cuenta">
          <div className="ea-me__id">
            <b>{name}</b>
            <small>{email}</small>
          </div>
          <Link href="/app/tu-memoria" role="menuitem" className="ea-me__it" onClick={() => setOpen(false)}>
            <IcShield size={14} />Tu memoria
          </Link>
          <button type="button" role="menuitem" className="ea-me__it" onClick={out} disabled={busy}>
            <IcLogout size={14} />{busy ? "Saliendo…" : "Cerrar sesión"}
          </button>
        </div>
      )}
    </div>
  );
}

/** El riel de íconos a la izquierda; en el teléfono, la barra de pestañas de abajo. */
export default function Side({ name, email }: { name: string; email: string }) {
  const path = usePathname();
  const stats = useStats();
  const on = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  return (
    <aside className="ea-rail">
      <Link href="/app" aria-label="Estela" className="ea-rail__logo">
        <LogoMark size={20} />
      </Link>
      <nav className="ea-rail__nav" aria-label="App">
        {NAV.map((n) => {
          const k = "count" in n && stats ? stats[n.count] : null;
          const what = k != null && "unit" in n ? plural(k, n.unit[0], n.unit[1]) : "";
          return (
            <Tooltip key={n.href} side="right" delay={250} content={<span className="ea-tipl">{n.label}{what && <small>{what}</small>}</span>}>
              <Link href={n.href} aria-current={on(n.href) ? "page" : undefined} aria-label={what ? `${n.label}, ${what}` : n.label}>
                <n.icon size={18} />
                <span>{n.label}</span>
              </Link>
            </Tooltip>
          );
        })}
      </nav>
      <Me name={name} email={email} className="ea-me--rail" />
    </aside>
  );
}
