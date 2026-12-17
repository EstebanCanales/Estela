import { headers } from "next/headers";
import ConnectView from "@/components/app/ConnectView";
export const metadata = { title: "Conectar · Estela" };

// El servidor MCP corre en la compu de la persona, no aquí: la ruta va relativa a una copia
// del repo (`node ./scripts/mcp.mjs` desde la carpeta de Estela). Nunca se muestra la ruta
// del servidor, que no existe en su compu y además revela cómo está armado el servidor.
const MCP_PATH = "./scripts/mcp.mjs";

const HOST = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*(?::\d{1,5})?$|^\[[0-9a-f:.]+\](?::\d{1,5})?$/i;

/**
 * La dirección pública de Estela para los ejemplos. Primero ESTELA_PUBLIC_URL; en Vercel, la
 * dirección de producción del proyecto. Si no hay ninguna, el Host de la petición, solo si
 * parece un host de verdad. X-Forwarded-Host solo se usa con ESTELA_TRUST_PROXY=1 (cuando
 * hay un proxy propio delante que lo pone él).
 */
async function publicBase() {
  const configured = process.env.ESTELA_PUBLIC_URL?.trim();
  if (configured && /^https?:\/\/[^\s/]+/i.test(configured)) return configured.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel && HOST.test(vercel)) return `https://${vercel}`;
  const h = await headers();
  const trustProxy = process.env.ESTELA_TRUST_PROXY === "1";
  const candidates = [trustProxy ? h.get("x-forwarded-host")?.split(",")[0].trim() : null, h.get("host")];
  const host = candidates.find((x): x is string => !!x && HOST.test(x)) || "localhost:3000";
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(host);
  const fwdProto = trustProxy ? h.get("x-forwarded-proto")?.split(",")[0].trim() : null;
  const proto = fwdProto === "http" || fwdProto === "https" ? fwdProto : local ? "http" : "https";
  return `${proto}://${host}`;
}

export default async function Page() {
  return <ConnectView base={await publicBase()} mcpPath={MCP_PATH} />;
}
