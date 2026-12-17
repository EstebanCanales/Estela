export type Memory = {
  id: string;
  text: string;
  kind: "dato" | "preferencia" | "decision" | "proyecto" | "persona";
  source: string;
  sessionId?: string;
  createdAt: string;
  updatedAt: string;
  history: { text: string; at: string; source: string }[];
  recalls: number;
};

export const KIND_LABEL: Record<Memory["kind"], string> = {
  dato: "Dato",
  preferencia: "Preferencia",
  decision: "Decisión",
  proyecto: "Proyecto",
  persona: "Persona",
};

export async function api<T = any>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const r = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers || {}) },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || "Algo salió mal.");
  return out as T;
}

export function ago(iso: string) {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return "ahora";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  if (d < 30) return `hace ${d} d`;
  return new Date(iso).toLocaleDateString("es", { day: "numeric", month: "short" });
}
