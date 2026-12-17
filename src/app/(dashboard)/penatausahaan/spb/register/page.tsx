import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isSpbAuthorized } from "@/modules/penatausahaan/sp2b.service";
import SpbRegisterView from "@/components/penatausahaan/SpbRegisterView";

export default async function RegisterSpbPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (!isSpbAuthorized(session, "read")) {
    redirect("/dashboard");
  }

  return <SpbRegisterView />;
}
