const WORDS = ["Sesiones", "Preferencias", "Decisiones", "Archivos", "Proyectos", "Personas", "Contexto"];

export default function Marquee() {
  const row = [...WORDS, ...WORDS];
  return (
    <div className="gx-marquee" aria-hidden="true">
      <div className="gx-marquee__track">
        {row.map((w, i) => (
          <span key={i}>
            {w}
            <i />
          </span>
        ))}
      </div>
    </div>
  );
}
