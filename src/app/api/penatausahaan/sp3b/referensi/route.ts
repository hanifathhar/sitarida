import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  getBelanjaReferensiForSp3b,
  getNextSp3bSequence,
  getPendapatanReferensiForSp3b,
  isSp3bAuthorized,
} from "@/modules/penatausahaan/sp3b.service";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!isSp3bAuthorized(session, "read")) {
      return NextResponse.json(
        { success: false, error: "Akses ditolak ke referensi SP3B." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type"); // "next-no" | "pendapatan" | "belanja"
    const tahunParam = searchParams.get("tahun");
    const kd_skpd = searchParams.get("kd_skpd") || "";
    const kd_unit = searchParams.get("kd_unit") || undefined;
    const jenis = searchParams.get("jenis") || "JKN";
    const q = searchParams.get("q") || undefined;
    const excludeSp3bId = searchParams.get("excludeSp3bId") || undefined;

    const tahunAnggaran = tahunParam
      ? parseInt(tahunParam, 10)
      : session.tahunAnggaran || 2026;

    if (!kd_skpd) {
      return NextResponse.json(
        { success: false, error: "Parameter kd_skpd wajib disertakan" },
        { status: 400 }
      );
    }

    if (type === "next-no") {
      const data = await getNextSp3bSequence({
        tahunAnggaran,
        kd_skpd,
        kd_unit,
        jenis,
      });
      return NextResponse.json({ success: true, data });
    }

    if (type === "pendapatan") {
      const data = await getPendapatanReferensiForSp3b({
        tahunAnggaran,
        kd_skpd,
        kd_unit,
        q,
      });
      return NextResponse.json({ success: true, data });
    }

    if (type === "belanja") {
      const data = await getBelanjaReferensiForSp3b({
        tahunAnggaran,
        kd_skpd,
        kd_unit,
        excludeSp3bId,
      });
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json(
      { success: false, error: "Parameter type tidak valid" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("GET /api/penatausahaan/sp3b/referensi error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memuat referensi SP3B" },
      { status: 500 }
    );
  }
}
