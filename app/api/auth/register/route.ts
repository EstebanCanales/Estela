import { register, startSession } from "@/lib/auth";
import { body, fail, json } from "@/lib/http";

export async function POST(req: Request) {
  const { email = "", name = "", password = "" } = await body(req);
  const r = await register(String(email), String(name), String(password));
  if ("error" in r) return fail(r.error!);
  await startSession(r.user.id);
  return json({ user: r.user }, 201);
}
