import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  getSpbScopeData,
  isSpbAuthorized,
  listSp2b,
  saveSp2b,
  SaveSp2bPayload,
  verifySp2b,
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
        { success: false, error: "Akses ditolak ke menu SPB." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    if (searchParams.get("scope") === "true") {
      const scopeData = await getSpbScopeData(session);
      return NextResponse.json({ success: true, data: scopeData });
    }

    const tahunParam = searchParams.get("tahun");
    const tahunAnggaran = tahunParam
      ? parseInt(tahunParam, 10)
      : session.tahunAnggaran || 2026;
    const opdId = searchParams.get("opdId") || undefined;
    const kd_skpd = searchParams.get("kd_skpd") || undefined;
    const jenis = searchParams.get("jenis") || undefined;
    const tahap = searchParams.get("tahap") || undefined;
    const bulanParam = searchParams.get("bulan");
    const bulan = bulanParam && bulanParam !== "ALL" ? parseInt(bulanParam, 10) : undefined;
    const verif = searchParams.get("verif") || undefined;
    const q = searchParams.get("q") || undefined;

    const result = await listSp2b({
      tahunAnggaran,
      opdId,
      kd_skpd,
      jenis,
      tahap,
      bulan,
      verif,
      q,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error("GET /api/penatausahaan/spb error:", error);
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

    if (!isSpbAuthorized(session, "write")) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki izin menyimpan SPB." },
        { status: 403 }
      );
    }

    const body: SaveSp2bPayload = await req.json();
    const saved = await saveSp2b({
      ...body,
      tahunAnggaran: body.tahunAnggaran || session.tahunAnggaran || 2026,
    });

    return NextResponse.json({
      success: true,
      message: body.id
        ? "Dokumen SPB berhasil diperbarui."
        : "Dokumen SPB berhasil diterbitkan dan status SP3B diperbarui.",
      data: saved,
    });
  } catch (error: any) {
    console.error("POST /api/penatausahaan/spb error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menyimpan dokumen SPB" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    if (!isSpbAuthorized(session, "verify")) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki izin verifikasi SPB." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, verif } = body;
    if (!id || (verif !== "0" && verif !== "1")) {
      return NextResponse.json(
        { success: false, error: "Parameter id dan verif (0/1) wajib valid." },
        { status: 400 }
      );
    }

    const updated = await verifySp2b({
      id,
      verif,
      actorNama: session.namaLengkap || session.username,
    });

    return NextResponse.json({
      success: true,
      message:
        verif === "1"
          ? "Dokumen SPB berhasil diverifikasi."
          : "Verifikasi dokumen SPB dibatalkan.",
      data: updated,
    });
  } catch (error: any) {
    console.error("PATCH /api/penatausahaan/spb error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal memverifikasi SPB" },
      { status: 400 }
    );
  }
}
