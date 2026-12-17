import { redirect } from "next/navigation";
import { PageHead } from "@/components/app/bits";
export const metadata = { title: "Flujo · Estela" };

// El lienzo de Flujo lo arma otra rama; aquí solo queda su lugar. Los enlaces viejos a un recuerdo
// (/app?m=…) siguen abriéndolo, ahora en Memoria.
export default async function Page({ searchParams }: { searchParams: Promise<{ m?: string }> }) {
  const { m } = await searchParams;
  if (m) redirect(`/app/memoria?m=${encodeURIComponent(m)}`);
  return (
    <div className="ea-page">
      <PageHead title="Flujo" />
    </div>
  );
}
