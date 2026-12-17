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

/** Lo que se le muestra a la persona cuando algo falla: corto y sin jerga. */
export const errMsg = (e: unknown) => (e instanceof Error && e.message ? e.message : "Algo salió mal. Intenta otra vez.");

export async function api<T = any>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, {
      ...init,
      headers: { "content-type": "application/json", ...(init?.headers || {}) },
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    });
  } catch {
    throw new Error("No hay conexión. Revisa tu internet e intenta otra vez.");
  }
  const out = await r.json().catch(() => ({}));
  if (r.status === 401) {
    // La sesión se venció o se cerró en otra pestaña: de vuelta a entrar.
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/app")) window.location.href = "/entrar";
    throw new Error("Tu sesión terminó. Entra otra vez.");
  }
  if (!r.ok) throw new Error(out.error || "Algo salió mal. Intenta otra vez.");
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

/** "1 sesión", "2 sesiones". */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Una línea que escribió la persona, no la IA: "Usuario: …", "Yo: …", "User: …". */
export const MINE = /^\s*(usuario|user|yo|t[uú]|you|human|humano|cliente)\s*:/i;
const SPEAKER = /^\s*[^:\n]{1,24}:\s*/;

/** La vista previa de una sesión: si la conversación marca quién habla, solo las líneas de la persona. */
export function userPreview(text: string) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const marked = lines.some((l) => SPEAKER.test(l));
  if (!marked) return lines.join(" ");
  const out: string[] = [];
  let mine = false;
  for (const l of lines) {
    if (SPEAKER.test(l)) mine = MINE.test(l);
    if (mine) out.push(l.replace(SPEAKER, ""));
  }
  return (out.length ? out : lines.map((l) => l.replace(SPEAKER, ""))).join(" ");
}

const BRANDS = ["Claude", "ChatGPT", "Cursor", "Gemini", "Copilot", "Perplexity", "OpenAI", "Anthropic", "MCP"];
/** El nombre de una IA como se escribe de verdad: "chatgpt" → "ChatGPT", "escrito a mano" → "Escrito a mano". */
export function aiName(name: string) {
  let out = name.trim();
  for (const b of BRANDS) out = out.replace(new RegExp(`\\b${b}\\b`, "gi"), b);
  return out.charAt(0).toUpperCase() + out.slice(1);
}
