/** Marca de Estela: un punto que avanza y deja su estela de puntos más chicos. */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="16.6" cy="7.4" r="5.4" fill="currentColor" />
      <circle cx="8.9" cy="13.2" r="3.1" fill="currentColor" opacity=".7" />
      <circle cx="4.3" cy="17.4" r="1.9" fill="currentColor" opacity=".45" />
      <circle cx="1.6" cy="20.6" r="1.1" fill="currentColor" opacity=".28" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="gx-wordmark">estela</span>
    </span>
  );
}
