import { NextResponse } from "next/server";
import { apiUser, type PublicUser } from "./auth";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Corre el handler solo si hay usuario (llave de API o cookie). */
export async function withUser(fn: (u: PublicUser) => Promise<Response>) {
  const u = await apiUser();
  if (!u) return fail("Falta una llave de API válida o iniciar sesión.", 401);
  return fn(u);
}

export async function body<T = any>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return {} as T;
  }
}
