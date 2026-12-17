import path from "node:path";
import { headers } from "next/headers";
import ConnectView from "@/components/app/ConnectView";
export const metadata = { title: "Conectar · Estela" };

export default async function Page() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return <ConnectView base={`${proto}://${host}`} mcpPath={path.join(process.cwd(), "scripts", "mcp.mjs")} />;
}
