const WORDS = ["Memoria persistente", "Sesiones", "Hechos", "Preferencias", "Archivos", "Servidor MCP", "API", "Privada por defecto"];

export default function Marquee() {
  const row = (
    <>
      {WORDS.map((w) => (
        <span key={w} className="flex items-center">
          <span className="px-6">{w}</span>
          <span className="text-[var(--dim)]">{"//////////"}</span>
        </span>
      ))}
    </>
  );
  return (
    <div className="border-t border-[var(--line)]" aria-hidden="true">
      <div className="gx-marquee gx-mono py-4 text-[12px] text-[var(--alabaster)]">
        <div className="gx-marquee__track">
          {row}
          {row}
        </div>
      </div>
    </div>
  );
}
