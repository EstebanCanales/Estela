import type { Metadata } from "next";
import SessionDetail from "@/components/app/SessionDetail";
import { currentUser } from "@/lib/auth";
import { read } from "@/lib/store";

// El título de la pestaña es el de la sesión, si es tuya.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const u = await currentUser();
  const title = u ? await read((db) => db.sessions.find((s) => s.id === id && s.userId === u.id)?.title) : undefined;
  return { title: `${title || "Sesión"} · Estela` };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SessionDetail id={id} />;
}
