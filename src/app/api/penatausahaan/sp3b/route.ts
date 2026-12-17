import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  getSp3bScopeData,
  isSp3bAuthorized,
  listSp3bByScope,
  saveSp3b,
  SaveSp3bPayload,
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
        { success: false, error: "Akses ditolak ke menu SP3B." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const scopeOnly = searchParams.get("scope") === "true";

    if (scopeOnly) {
      const scopeData = await getSp3bScopeData(session);
      return NextResponse.json({ success: true, data: scopeData });
    }

    const tahunParam = searchParams.get("tahun");
    const opdId = searchParams.get("opdId");
    const unitKerjaId = searchParams.get("unitKerjaId") || undefined;
    const jenis = searchParams.get("jenis") || undefined;
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("q") || undefined;

    const tahunAnggaran = tahunParam
      ? parseInt(tahunParam, 10)
      : session.tahunAnggaran || 2026;

    if (!opdId) {
      return NextResponse.json(
        { success: false, error: "Parameter opdId wajib disertakan" },
        { status: 400 }
      );
    }

    const result = await listSp3bByScope({
      tahunAnggaran,
      opdId,
      unitKerjaId: unitKerjaId === "ALL" ? undefined : unitKerjaId,
      jenis,
      status,
      search,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error("GET /api/penatausahaan/sp3b error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!isSp3bAuthorized(session, "write")) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki izin untuk menyimpan SP3B." },
        { status: 403 }
      );
    }

    const body: SaveSp3bPayload = await req.json();
    const tahunAnggaran = body.tahunAnggaran || session.tahunAnggaran || 2026;

    const saved = await saveSp3b({
      ...body,
      tahunAnggaran,
    });

    return NextResponse.json({
      success: true,
      message: body.id
        ? "Dokumen SP3B berhasil diperbarui."
        : "Dokumen SP3B berhasil dibuat.",
      data: saved,
    });
  } catch (error: any) {
    console.error("POST /api/penatausahaan/sp3b error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menyimpan dokumen SP3B" },
      { status: 400 }
    );
  }
}
