import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isSp3bAuthorized } from "@/modules/penatausahaan/sp3b.service";
import Sp3bManagementView from "@/components/penatausahaan/Sp3bManagementView";

export default async function Sp3bPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (!isSp3bAuthorized(session, "read")) {
    redirect("/dashboard");
  }

  return <Sp3bManagementView />;
}
