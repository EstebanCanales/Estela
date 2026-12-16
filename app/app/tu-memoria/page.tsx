import YoursView from "@/components/app/YoursView";
import { currentUser } from "@/lib/auth";
export const metadata = { title: "Tu memoria · Estela" };
export default async function Page() {
  const u = await currentUser();
  return <YoursView name={u?.name || ""} email={u?.email || ""} />;
}
