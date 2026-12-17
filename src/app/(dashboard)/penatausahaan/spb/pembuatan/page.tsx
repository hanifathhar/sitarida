import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isSpbAuthorized } from "@/modules/penatausahaan/sp2b.service";
import SpbManagementView from "@/components/penatausahaan/SpbManagementView";

export default async function PembuatanSpbPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (!isSpbAuthorized(session, "read")) {
    redirect("/dashboard");
  }

  return <SpbManagementView />;
}
