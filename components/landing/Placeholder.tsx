/** Cuadro de vidrio que reserva el lugar de una captura de la app. */
export default function Placeholder({ label = "App", tall = false }: { label?: string; tall?: boolean }) {
  return (
    <div className="gx-phwrap gx-reveal">
      <div className={`gx-ph${tall ? " gx-ph--tall" : ""}`}>
        <span>{label}</span>
      </div>
    </div>
  );
}
