import { redirect } from "next/navigation";
import "@/components/landing/landing.css";
import "@/components/app/estela.css";
import { currentUser } from "@/lib/auth";
import AuthForm from "@/components/app/AuthForm";

export const metadata = { title: "Empezar · Estela" };
export const dynamic = "force-dynamic";

export default async function Page() {
  if (await currentUser()) redirect("/app");
  return <AuthForm mode="empezar" />;
}
