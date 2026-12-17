import { login, startSession } from "@/lib/auth";
import { body, clientIp, fail, guard, json } from "@/lib/http";

export async function POST(req: Request) {
  return guard(async () => {
    const { email, password } = await body(req, 16 * 1024);
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return fail("Faltan el correo o la contraseña.", 400);
    }
    const r = await login(email, password, clientIp(req));
    if ("error" in r) return fail(r.error, r.status, r.retryAfter ? { "retry-after": String(r.retryAfter) } : undefined);
    await startSession(r.user.id);
    return json({ user: r.user });
  });
}
