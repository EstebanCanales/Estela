// Íconos de línea de 16px: trazo de 1.5, puntas redondas, sin rellenos, geometría simple.
// Todos comparten la misma caja (16×16) y un margen óptico de unos 2px.
type P = { size?: number; className?: string };
const I = ({ size = 16, className, children }: P & { children: React.ReactNode }) => (
  <svg
    viewBox="0 0 16 16"
    width={size}
    height={size}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    {children}
  </svg>
);

/** Memoria: un punto con su estela detrás. */
export const IcMemory = (p: P) => <I {...p}><circle cx="10.75" cy="5.25" r="2.5" /><path d="M3.25 12.75 8.4 7.6M4 8.5 6.25 6.25M7.5 12l2.25-2.25" /></I>;
/** Sesiones: una burbuja de conversación. */
export const IcSessions = (p: P) => <I {...p}><path d="M4.5 3h7A1.5 1.5 0 0 1 13 4.5v5a1.5 1.5 0 0 1-1.5 1.5H8.25L5.5 13v-2h-1A1.5 1.5 0 0 1 3 9.5v-5A1.5 1.5 0 0 1 4.5 3Z" /></I>;
/** Actividad: un pulso. */
export const IcActivity = (p: P) => <I {...p}><path d="M2 8.5h2.5L6 4.5l3.5 7L11 8.5h3" /></I>;
/** Conectar: dos eslabones. */
export const IcConnect = (p: P) => <I {...p}><path d="M7 9a2.5 2.5 0 0 0 3.5 0l2-2A2.5 2.5 0 0 0 9 3.5l-.5.5" /><path d="M9 7a2.5 2.5 0 0 0-3.5 0l-2 2A2.5 2.5 0 0 0 7 12.5l.5-.5" /></I>;
/** Grafo: tres puntos unidos. */
export const IcGraph = (p: P) => <I {...p}><circle cx="4" cy="11.5" r="1.75" /><circle cx="12" cy="11" r="1.75" /><circle cx="8.5" cy="4" r="1.75" /><path d="M5.3 10.3 7.6 5.5M9.4 5.6l1.8 3.9M5.75 11.4h4.5" /></I>;
/** Tu memoria: un escudo. */
export const IcShield = (p: P) => <I {...p}><path d="M8 2.25 12.75 4v3.75c0 2.9-2 4.9-4.75 6-2.75-1.1-4.75-3.1-4.75-6V4Z" /></I>;
export const IcSearch = (p: P) => <I {...p}><circle cx="7.25" cy="7.25" r="4.25" /><path d="m10.5 10.5 3 3" /></I>;
export const IcPlus = (p: P) => <I {...p}><path d="M8 3.5v9M3.5 8h9" /></I>;
export const IcClose = (p: P) => <I {...p}><path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /></I>;
export const IcLogout = (p: P) => <I {...p}><path d="M6.5 2.75h-2a1.5 1.5 0 0 0-1.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h2" /><path d="M10.5 5.25 13.25 8l-2.75 2.75M13.25 8H6.5" /></I>;
export const IcArrowLeft = (p: P) => <I {...p}><path d="M12.5 8h-9M7 4.5 3.5 8 7 11.5" /></I>;
export const IcArrowRight = (p: P) => <I {...p}><path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" /></I>;
export const IcEnter = (p: P) => <I {...p}><path d="M12.5 3.5v4.25a1.5 1.5 0 0 1-1.5 1.5H4" /><path d="M6.5 6.5 3.75 9.25 6.5 12" /></I>;
export const IcEdit = (p: P) => <I {...p}><path d="M10.25 3.25 12.75 5.75 6 12.5H3.5V10Z" /></I>;
export const IcTrash = (p: P) => <I {...p}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.5 8.25a1 1 0 0 0 1 .75h4a1 1 0 0 0 1-.75l.5-8.25" /></I>;
export const IcClock = (p: P) => <I {...p}><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3l2 1.25" /></I>;
export const IcUser = (p: P) => <I {...p}><circle cx="8" cy="5.75" r="2.5" /><path d="M3.5 13c.6-2.1 2.4-3.25 4.5-3.25s3.9 1.15 4.5 3.25" /></I>;
export const IcChevron = (p: P) => <I {...p}><path d="m6 4 4 4-4 4" /></I>;
/** Flujo: dos nodos unidos por una línea. */
export const IcFlow = (p: P) => <I {...p}><rect x="2.5" y="2.75" width="4.5" height="3.5" rx="1" /><rect x="9" y="9.75" width="4.5" height="3.5" rx="1" /><path d="M7 4.5h1.75a1.5 1.5 0 0 1 1.5 1.5v3.75" /></I>;
/** Filtro: un embudo. */
export const IcFilter = (p: P) => <I {...p}><path d="M2.75 3.5h10.5L9.25 8.5v4l-2.5 1.25V8.5Z" /></I>;
/** Descargar: una flecha hacia una bandeja. */
export const IcDownload = (p: P) => <I {...p}><path d="M8 2.75v7.5M4.75 7 8 10.25 11.25 7M3 13.25h10" /></I>;
