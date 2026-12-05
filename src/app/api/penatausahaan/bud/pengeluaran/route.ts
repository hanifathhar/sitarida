import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { budService, isBudAuthorized } from "@/modules/penatausahaan/bud.service";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!isBudAuthorized(session)) {
      return NextResponse.json(
        {
          success: false,
          error: "Akses ditolak. Modul BUD hanya dapat diakses oleh BUD, Bidang Perbendaharaan, dan Superadmin.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");
    const id = searchParams.get("id");

    if (action === "jurnal-detail" && id) {
      const data = await budService.getJurnalDetailPengeluaranBud(id);
      return NextResponse.json({ success: true, data });
    }

    const tahunParam = searchParams.get("tahun");
    const opdId = searchParams.get("opdId") || undefined;
    const jenis_sp2d = searchParams.get("jenis_sp2d") || undefined;
    const status_posting = searchParams.get("status_posting") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const search = searchParams.get("q") || undefined;
    const page = searchParams.get("page") ? parseInt(searchParams.get("page")!, 10) : 1;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 20;

    const tahunAnggaran = tahunParam
      ? parseInt(tahunParam, 10)
      : session.tahunAnggaran || 2026;

    const result = await budService.getPengeluaranList({
      tahunAnggaran,
      opdId,
      jenis_sp2d,
      status_posting,
      startDate,
      endDate,
      search,
      page,
      limit,
    });

    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    console.error("GET /api/penatausahaan/bud/pengeluaran error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Gagal memuat daftar pengeluaran daerah" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    if (!isBudAuthorized(session)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Akses ditolak. Modul BUD hanya dapat diakses oleh BUD, Bidang Perbendaharaan, dan Superadmin.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();

    if (body.action === "posting") {
      const result = await budService.postJurnalPengeluaranBud(body.ids || []);
      return NextResponse.json({
        success: true,
        message: `${result.postedCount} SP2D pengeluaran berhasil diposting ke jurnal`,
        data: result,
      });
    }

    if (body.action === "unposting") {
      const result = await budService.unpostJurnalPengeluaranBud(body.ids || []);
      return NextResponse.json({
        success: true,
        message: `${result.unpostedCount} SP2D pengeluaran berhasil dibatalkan postingnya`,
        data: result,
      });
    }

    return NextResponse.json(
      { success: false, error: "Action tidak dikenal" },
      { status: 400 }
    );
  } catch (err: any) {
    console.error("POST /api/penatausahaan/bud/pengeluaran error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Gagal memproses posting jurnal pengeluaran" },
      { status: 400 }
    );
  }
}

