// Íconos de línea de 16px para la barra lateral y los encabezados.
const I = ({ d, children }: { d?: string; children?: React.ReactNode }) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d ? <path d={d} /> : children}
  </svg>
);
export const IcMemory = () => <I><circle cx="3.5" cy="11.5" r="1.2" /><circle cx="7.5" cy="7.5" r="1.4" /><circle cx="12.5" cy="4" r="1.8" /><path d="M4.4 10.6 6.5 8.5M8.7 6.6l2.3-1.6" /></I>;
export const IcSessions = () => <I d="M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2H7l-3 2.5v-2.5h0a1.5 1.5 0 0 1-1.5-1.5Z" />;
export const IcActivity = () => <I d="M1.5 8h3l1.8-4.5 3.4 9 1.8-4.5h3" />;
export const IcConnect = () => <I><circle cx="5" cy="11" r="2.5" /><path d="M6.8 9.2 13 3m-2 0h2v2m-3.5 1.5 1.5 1.5" /></I>;
export const IcShield = () => <I d="M8 1.8 13 3.6v4c0 3.2-2.2 5.4-5 6.6-2.8-1.2-5-3.4-5-6.6v-4Z" />;
export const IcSearch = () => <I><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></I>;
export const IcPlus = () => <I d="M8 3v10M3 8h10" />;
