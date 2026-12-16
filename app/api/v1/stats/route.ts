import { stats } from "@/lib/memory";
import { json, withUser } from "@/lib/http";

export async function GET() {
  return withUser(async (u) => json(await stats(u.id)));
}
