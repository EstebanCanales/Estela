import Link from "next/link";
import { Wordmark } from "./Logo";

const LINKS = [
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#funciones", label: "Funciones" },
  { href: "#conectar", label: "Conectar" },
  { href: "#privacidad", label: "Privacidad" },
];

export default function Nav() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="gx-wrap flex h-20 items-center justify-between">
        <Link href="/" aria-label="Genio, inicio">
          <Wordmark />
        </Link>
        <nav className="flex items-center" aria-label="Principal">
          <ul className="hidden border border-[var(--line)] md:flex">
            {LINKS.map((l) => (
              <li key={l.href} className="border-r border-[var(--line)] last:border-r-0">
                <a href={l.href} className="gx-mono block px-4 py-2.5 text-[var(--mute)] transition-colors hover:bg-[var(--alabaster)] hover:text-[var(--onyx)]">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <Link href="/login" className="gx-mono ml-3 border border-[var(--alabaster)] bg-[var(--alabaster)] px-4 py-2.5 text-[var(--onyx)] transition-colors hover:bg-white">
            Entrar
          </Link>
        </nav>
      </div>
    </header>
  );
}
