import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  isNotaPemesananAuthorized,
  notaPemesananService,
  type JnsBelanjaType,
} from "@/modules/penatausahaan/nota-pemesanan.service";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isNotaPemesananAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const option = searchParams.get("option");
    const tahunAnggaran =
      Number(searchParams.get("tahun")) || session.tahunAnggaran || 2026;
    const kd_skpd = searchParams.get("kd_skpd") || undefined;

    if (option === "scope") {
      const data = await notaPemesananService.getScopeOptions(session);
      return NextResponse.json({ success: true, data });
    }

    if (option === "sub-kegiatan") {
      const data = await notaPemesananService.getSubKegiatan(session, {
        tahunAnggaran,
        kd_skpd,
      });
      return NextResponse.json({ success: true, data });
    }

    if (option === "rekening") {
      const kd_sub_kegiatan = searchParams.get("kd_sub_kegiatan") || "";
      const jns_belanja = (searchParams.get("jns_belanja") || "PERSEDIAAN") as JnsBelanjaType;
      if (!kd_skpd || !kd_sub_kegiatan) {
        return NextResponse.json(
          { success: false, error: "kd_skpd dan kd_sub_kegiatan wajib diisi." },
          { status: 400 }
        );
      }
      const data = await notaPemesananService.getRekeningByJenis({
        tahunAnggaran,
        kd_skpd,
        kd_sub_kegiatan,
        jns_belanja,
      });
      return NextResponse.json({ success: true, data });
    }

    if (option === "trdpo") {
      const kd_sub_kegiatan = searchParams.get("kd_sub_kegiatan") || "";
      const kd_rek6 = searchParams.get("kd_rek6") || "";
      const excludeHeaderId = searchParams.get("excludeHeaderId") || undefined;
      if (!kd_skpd || !kd_sub_kegiatan || !kd_rek6) {
        return NextResponse.json(
          { success: false, error: "kd_skpd, kd_sub_kegiatan, dan kd_rek6 wajib diisi." },
          { status: 400 }
        );
      }
      const data = await notaPemesananService.getTrdpoBarang({
        tahunAnggaran,
        kd_skpd,
        kd_sub_kegiatan,
        kd_rek6,
        excludeHeaderId,
      });
      return NextResponse.json({ success: true, data });
    }

    if (option === "ssh") {
      const search = searchParams.get("search") || undefined;
      const data = await notaPemesananService.getSshBarang({
        tahunAnggaran,
        search,
      });
      return NextResponse.json({ success: true, data });
    }

    if (option === "next-nomor") {
      if (!kd_skpd) {
        return NextResponse.json({ success: false, error: "kd_skpd wajib diisi." }, { status: 400 });
      }
      const no_pemesanan = await notaPemesananService.getNextNoPemesanan(tahunAnggaran, kd_skpd);
      return NextResponse.json({ success: true, data: { no_pemesanan } });
    }

    const list = await notaPemesananService.listNotaPemesanan(session, {
      tahunAnggaran,
      kd_skpd,
      kd_unit: searchParams.get("kd_unit") || undefined,
      jns_belanja: searchParams.get("jns_belanja") || undefined,
      search: searchParams.get("search") || undefined,
    });

    return NextResponse.json({ success: true, data: list });
  } catch (err: unknown) {
    console.error("GET /api/penatausahaan/pengajuan/nota-pemesanan error:", err);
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
    if (!isNotaPemesananAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const body = await req.json();
    const res = await notaPemesananService.saveNotaPemesanan(session, {
      ...body,
      tahunAnggaran: Number(body.tahunAnggaran) || session.tahunAnggaran || 2026,
    });

    return NextResponse.json({ success: true, data: res });
  } catch (err: unknown) {
    console.error("POST /api/penatausahaan/pengajuan/nota-pemesanan error:", err);
    const message = err instanceof Error ? err.message : "Gagal menyimpan Nota Pemesanan.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
