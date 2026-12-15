import Link from "next/link";
import { Wordmark } from "./Logo";

const LINKS = [
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "#producto", label: "Producto" },
  { href: "#conectar", label: "Conectar" },
  { href: "#privacidad", label: "Privacidad" },
];

export default function Nav() {
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="gx-wrap relative flex h-20 items-center justify-between">
        <Link href="/" aria-label="Genio, inicio">
          <Wordmark />
        </Link>
        <nav aria-label="Principal" className="absolute left-1/2 hidden -translate-x-1/2 md:block">
          <div className="gx-pill">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href}>
                {l.label}
              </a>
            ))}
          </div>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="hidden px-3 text-[13px] text-[var(--mute)] transition-colors hover:text-[var(--alabaster)] sm:block">
            Entrar
          </Link>
          <Link href="/login" className="gx-chrome !h-9 !px-4 !text-[13px]">
            Empezar
          </Link>
        </div>
      </div>
    </header>
  );
}
