import { redirect } from "next/navigation";
import FlowView from "@/components/app/flow/FlowView";

export const metadata = { title: "Flujo · Estela" };

// Inicio de la app: el flujo de nodos. Los enlaces viejos a un recuerdo (/app?m=…) abren Memoria.
export default async function Page({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  if (m) redirect(`/app/memoria?m=${encodeURIComponent(m)}`);
  return <FlowView />;
}
