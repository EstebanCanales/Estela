import { login, startSession } from "@/lib/auth";
import { body, fail, json } from "@/lib/http";

export async function POST(req: Request) {
  const { email = "", password = "" } = await body(req);
  const r = await login(String(email), String(password));
  if ("error" in r) return fail(r.error!, 401);
  await startSession(r.user.id);
  return json({ user: r.user });
}
