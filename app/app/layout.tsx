import { redirect } from "next/navigation";
import "@/components/landing/landing.css";
import "@/components/app/app.css";
import { currentUser } from "@/lib/auth";
import Side from "@/components/app/Side";
import Palette from "@/components/app/Palette";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tu estela · Estela" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  return (
    <main className="gx ea" data-theme="dark">
      <div className="gx-grain" aria-hidden="true" />
      <div className="ea-shell">
        <Side name={user.name} email={user.email} />
        <div className="ea-main">{children}</div>
      </div>
      <Palette />
    </main>
  );
}
