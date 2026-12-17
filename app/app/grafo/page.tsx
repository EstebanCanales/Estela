import { redirect } from "next/navigation";

// El grafo se fue: Flujo, en /app, ocupa su lugar.
export default function Page() {
  redirect("/app");
}
