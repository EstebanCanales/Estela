import { NextResponse } from "next/server";
import { apiUser, type Caller } from "./auth";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400, headers?: Record<string, string>) =>
  NextResponse.json({ error }, { status, headers });

/** Un error con su código HTTP. `guard` y `withUser` lo convierten en respuesta. */
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Corre el handler y convierte un HttpError en respuesta (por ejemplo, un cuerpo muy grande). */
export async function guard(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof HttpError) return fail(e.message, e.status);
    throw e;
  }
}

/** Corre el handler solo si hay usuario (llave de API o cookie). */
export async function withUser(fn: (u: Caller) => Promise<Response>) {
  return guard(async () => {
    const u = await apiUser();
    if (!u) return fail("Falta una llave de API válida o iniciar sesión.", 401);
    return fn(u);
  });
}

/** Tamaño máximo de un cuerpo JSON, en bytes. Una sesión de 60 000 caracteres cabe de sobra. */
export const MAX_BODY = 1024 * 1024;

/**
 * Lee el cuerpo como JSON. Siempre devuelve un objeto: si el cuerpo no es un objeto
 * (vacío, `null`, un número, una lista, JSON roto) devuelve `{}`.
 * Si pasa de `max` bytes lanza un HttpError 413.
 */
export async function body<T = any>(req: Request, max = MAX_BODY): Promise<T> {
  const tooBig = () => new HttpError(413, "El cuerpo de la petición es demasiado grande.");
  if (Number(req.headers.get("content-length") || 0) > max) throw tooBig();
  let raw = "";
  if (req.body) {
    const reader = req.body.getReader();
    const decoder = new TextDecoder();
    let size = 0;
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch {
        return {} as T;
      }
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > max) {
        await reader.cancel().catch(() => {});
        throw tooBig();
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    raw += decoder.decode();
  }
  try {
    const v = JSON.parse(raw);
    return (v && typeof v === "object" && !Array.isArray(v) ? v : {}) as T;
  } catch {
    return {} as T;
  }
}

/** Texto opcional: solo si llega como texto; si no, `undefined`. */
export const optString = (v: unknown) => (typeof v === "string" ? v : undefined);

/** La IP de quien llama, para limitar intentos. Detrás de un proxy viene en x-forwarded-for. */
export function clientIp(req: Request) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}
