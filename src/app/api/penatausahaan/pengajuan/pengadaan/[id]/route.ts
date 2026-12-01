import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import type { JnsBelanjaType } from "@/modules/penatausahaan/nota-pemesanan.service";
import {
  isPenerimaanBarangAuthorized,
  isPengadaanAuthorized,
  pengadaanService,
} from "@/modules/penatausahaan/pengadaan.service";

function parseJenis(raw: string | null | undefined): JnsBelanjaType {
  return (raw || "PERSEDIAAN").toUpperCase() === "MODAL" ? "MODAL" : "PERSEDIAAN";
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isPengadaanAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const jenis = parseJenis(searchParams.get("jenis"));
    const data = await pengadaanService.getPengadaanById(session, jenis, id);
    return NextResponse.json({ success: true, data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memuat detail.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isPengadaanAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const jenis = parseJenis(body.jenis);
    const res = await pengadaanService.savePengadaan(
      session,
      {
        ...body,
        jenis,
        tahunAnggaran: Number(body.tahunAnggaran) || session.tahunAnggaran || 2026,
      },
      id
    );
    return NextResponse.json({ success: true, data: res });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui Pengadaan.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isPengadaanAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const jenis = parseJenis(body.jenis);

    if (body.action === "terima") {
      if (!isPenerimaanBarangAuthorized(session)) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Akses ditolak. Hanya Superadmin, Bidang Aset, atau Pengurus Barang yang dapat mengisi status penerimaan barang.",
          },
          { status: 403 }
        );
      }
      await pengadaanService.terimaBarang(session, jenis, id, {
        no_bap: body.no_bap,
        tgl_bap: body.tgl_bap,
      });
      return NextResponse.json({ success: true });
    }

    if (body.action === "batal-terima") {
      if (!isPenerimaanBarangAuthorized(session)) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Akses ditolak. Hanya Superadmin, Bidang Aset, atau Pengurus Barang yang dapat membatalkan penerimaan barang.",
          },
          { status: 403 }
        );
      }
      await pengadaanService.batalTerimaBarang(session, jenis, id);
      return NextResponse.json({ success: true });
    }

    await pengadaanService.toggleVerif(session, jenis, id, Boolean(body.verif));
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal mengubah status verifikasi.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isPengadaanAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const jenis = parseJenis(searchParams.get("jenis"));
    await pengadaanService.deletePengadaan(session, jenis, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal menghapus dokumen.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
