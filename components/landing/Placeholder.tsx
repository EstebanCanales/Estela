/** Cuadro gris que reserva el lugar de una captura de la app. */
export default function Placeholder({ label = "App", tall = false }: { label?: string; tall?: boolean }) {
  return (
    <div className={`gx-ph gx-reveal${tall ? " gx-ph--tall" : ""}`}>
      <span>{label}</span>
    </div>
  );
}
