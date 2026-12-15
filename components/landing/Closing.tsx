import Link from "next/link";
import AsciiVideo from "./AsciiVideo";
import { RED } from "./Hero";
import { Wordmark } from "./Logo";

export default function Closing() {
  return (
    <>
      <section className="relative h-[86svh] min-h-[560px] overflow-hidden">
        <AsciiVideo sources={RED} box={[0.5, 0.5, 1.15]} levels={[0.08, 0.6]} intensity={0.65} interactive={false} className="gx-ascii gx-ascii--close" />
        <div className="gx-wrap relative z-10 flex h-full flex-col items-center justify-center text-center">
          <h2 className="gx-h1 max-w-[12ch]">Empieza a recordar.</h2>
          <div className="mt-10">
            <Link href="/login" className="gx-chrome">
              Empezar gratis
            </Link>
          </div>
        </div>
      </section>
      <footer className="gx-wrap flex flex-col gap-6 border-t border-[var(--line)] py-10 text-[13px] text-[var(--dim)] sm:flex-row sm:items-center sm:justify-between">
        <Wordmark />
        <div className="flex gap-6">
          <a href="#como-funciona" className="transition-colors hover:text-[var(--alabaster)]">Cómo funciona</a>
          <a href="#conectar" className="transition-colors hover:text-[var(--alabaster)]">Conectar</a>
          <a href="#privacidad" className="transition-colors hover:text-[var(--alabaster)]">Privacidad</a>
        </div>
      </footer>
    </>
  );
}
