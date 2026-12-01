import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import type { JnsBelanjaType } from "@/modules/penatausahaan/nota-pemesanan.service";
import { notaPemesananService } from "@/modules/penatausahaan/nota-pemesanan.service";
import {
  isPengadaanAuthorized,
  pengadaanService,
} from "@/modules/penatausahaan/pengadaan.service";

function parseJenis(raw: string | null): JnsBelanjaType {
  return (raw || "PERSEDIAAN").toUpperCase() === "MODAL" ? "MODAL" : "PERSEDIAAN";
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isPengadaanAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const option = searchParams.get("option");
    const tahunAnggaran =
      Number(searchParams.get("tahun")) || session.tahunAnggaran || 2026;
    const kd_skpd = searchParams.get("kd_skpd") || undefined;
    const jenis = parseJenis(searchParams.get("jenis"));

    if (option === "scope") {
      const data = await pengadaanService.getScopeOptions(session);
      return NextResponse.json({ success: true, data });
    }

    if (option === "penerima") {
      const data = await pengadaanService.getPenerimaOptions(kd_skpd);
      return NextResponse.json({ success: true, data });
    }

    if (option === "pejabat") {
      const opdId = searchParams.get("opdId");
      if (!opdId) {
        return NextResponse.json(
          { success: false, error: "opdId wajib diisi." },
          { status: 400 }
        );
      }
      const data = await pengadaanService.getPejabatOptions(opdId);
      return NextResponse.json({ success: true, data });
    }

    if (option === "nota-pemesanan") {
      if (!kd_skpd) {
        return NextResponse.json(
          { success: false, error: "kd_skpd wajib diisi." },
          { status: 400 }
        );
      }
      const data = await pengadaanService.getNotaPemesananOptions(session, {
        tahunAnggaran,
        kd_skpd,
        jenis,
        excludeHeaderId: searchParams.get("excludeHeaderId") || undefined,
      });
      return NextResponse.json({ success: true, data });
    }

    if (option === "nota-detail") {
      const notaId = searchParams.get("notaId");
      if (!notaId) {
        return NextResponse.json(
          { success: false, error: "notaId wajib diisi." },
          { status: 400 }
        );
      }
      const data = await notaPemesananService.getNotaPemesananById(session, notaId);
      return NextResponse.json({ success: true, data });
    }

    if (option === "next-nomor") {
      if (!kd_skpd) {
        return NextResponse.json(
          { success: false, error: "kd_skpd wajib diisi." },
          { status: 400 }
        );
      }
      const kd_unit = searchParams.get("kd_unit") || undefined;
      const no_bukti = await pengadaanService.getNextNoBukti(
        jenis,
        tahunAnggaran,
        kd_skpd,
        kd_unit
      );
      return NextResponse.json({ success: true, data: { no_bukti } });
    }

    const list = await pengadaanService.listPengadaan(session, {
      jenis,
      tahunAnggaran,
      kd_skpd,
      kd_unit: searchParams.get("kd_unit") || undefined,
      search: searchParams.get("search") || undefined,
    });

    return NextResponse.json({ success: true, data: list });
  } catch (err: unknown) {
    console.error("GET /api/penatausahaan/pengajuan/pengadaan error:", err);
    const message = err instanceof Error ? err.message : "Terjadi kesalahan server.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isPengadaanAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const body = await req.json();
    const jenis = parseJenis(body.jenis);
    const res = await pengadaanService.savePengadaan(session, {
      ...body,
      jenis,
      tahunAnggaran: Number(body.tahunAnggaran) || session.tahunAnggaran || 2026,
    });

    return NextResponse.json({ success: true, data: res });
  } catch (err: unknown) {
    console.error("POST /api/penatausahaan/pengajuan/pengadaan error:", err);
    const message = err instanceof Error ? err.message : "Gagal menyimpan Pengadaan.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
