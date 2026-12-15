export function LogoMark({ size = 18 }: { size?: number }) {
  // Dos cuadros escalonados: un recuerdo que lleva a otro
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
      <rect x="1" y="1" width="8" height="8" fill="currentColor" />
      <rect x="9" y="9" width="8" height="8" fill="currentColor" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      <span className="text-[15px] font-medium tracking-[-0.02em]">Estela</span>
    </span>
  );
}
