import { register, startSession } from "@/lib/auth";
import { body, fail, guard, json } from "@/lib/http";

export async function POST(req: Request) {
  return guard(async () => {
    const { email = "", name = "", password = "" } = await body(req, 16 * 1024);
    const r = await register(String(email), String(name), String(password));
    if ("error" in r) return fail(r.error!);
    await startSession(r.user.id);
    return json({ user: r.user }, 201);
  });
}
