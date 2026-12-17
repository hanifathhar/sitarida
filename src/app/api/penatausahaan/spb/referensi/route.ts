import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  getNextSp2bSequence,
  getSp3bAvailableForSp2b,
  isSpbAuthorized,
} from "@/modules/penatausahaan/sp2b.service";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!isSpbAuthorized(session, "read")) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak ke referensi SPB." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // "sp3b-terbit" | "next-no"
    const tahunParam = searchParams.get("tahun");
    const tahunAnggaran = tahunParam
      ? parseInt(tahunParam, 10)
      : session.tahunAnggaran || 2026;
    const kd_skpd = searchParams.get("kd_skpd") || undefined;
    const kd_unit = searchParams.get("kd_unit") || undefined;
    const jenis = searchParams.get("jenis") || undefined;
    const excludeSp2bId = searchParams.get("excludeSp2bId") || undefined;

    if (type === "next-no") {
      const data = await getNextSp2bSequence({
        tahunAnggaran,
        kd_unit,
        kd_skpd,
        jenis,
      });
      return NextResponse.json({ success: true, data });
    }

    const data = await getSp3bAvailableForSp2b({
      tahunAnggaran,
      kd_skpd,
      jenis,
      excludeSp2bId,
    });
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("GET /api/penatausahaan/spb/referensi error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat referensi SPB" },
      { status: 500 }
    );
  }
}
