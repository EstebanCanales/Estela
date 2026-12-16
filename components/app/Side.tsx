"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Wordmark } from "@/components/landing/Logo";
import { useStats } from "./bits";

const NAV = [
  { href: "/app", label: "Memoria", count: "memories" },
  { href: "/app/sesiones", label: "Sesiones", count: "sessions" },
  { href: "/app/actividad", label: "Actividad", count: "recalls" },
  { href: "/app/conectar", label: "Conectar", count: "keys" },
  { href: "/app/tu-memoria", label: "Tu memoria" },
] as const;

export default function Side({ name, email }: { name: string; email: string }) {
  const path = usePathname();
  const router = useRouter();
  const stats = useStats();
  async function out() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }
  const on = (href: string) => (href === "/app" ? path === "/app" : path.startsWith(href));
  return (
    <aside className="ea-side">
      <Link href="/app" aria-label="Estela">
        <Wordmark />
      </Link>
      <button className="ea-search" onClick={() => window.dispatchEvent(new Event("estela:buscar"))}>
        <span>Buscar en tu memoria</span>
        <kbd>⌘K</kbd>
      </button>
      <nav className="ea-nav" aria-label="App">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={on(n.href) ? "page" : undefined}>
            <i />
            <span>{n.label}</span>
            {"count" in n && stats && <em>{stats[n.count]}</em>}
          </Link>
        ))}
      </nav>
      <div className="ea-side__foot">
        <div className="ea-me">
          <span className="ea-me__dot">{name.charAt(0).toUpperCase()}</span>
          <div className="min-w-0">
            <div className="text-[var(--alabaster)]">{name}</div>
            <div className="truncate">{email}</div>
          </div>
        </div>
        <button onClick={out}>Cerrar sesión</button>
      </div>
    </aside>
  );
}
