import { redirect } from "next/navigation";
import "@/components/app/estela.css";
import { currentUser } from "@/lib/auth";
import Side from "@/components/app/Side";
import Palette from "@/components/app/Palette";
import Topbar from "@/components/app/Topbar";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tu estela · Estela" };

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/entrar");
  return (
    <main className="gx ea" data-theme="dark">
      <div className="ea-shell">
        <Side name={user.name} email={user.email} />
        <div className="ea-frame">
          <Topbar name={user.name} email={user.email} />
          <div className="ea-main">{children}</div>
        </div>
      </div>
      <Palette />
    </main>
  );
}
