import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  isNotaPemesananAuthorized,
  notaPemesananService,
} from "@/modules/penatausahaan/nota-pemesanan.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isNotaPemesananAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    const data = await notaPemesananService.getNotaPemesananById(session, id);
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
    if (!isNotaPemesananAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();
    const res = await notaPemesananService.saveNotaPemesanan(
      session,
      {
        ...body,
        tahunAnggaran: Number(body.tahunAnggaran) || session.tahunAnggaran || 2026,
      },
      id
    );
    return NextResponse.json({ success: true, data: res });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui Nota Pemesanan.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    if (!isNotaPemesananAuthorized(session)) {
      return NextResponse.json({ success: false, error: "Akses ditolak." }, { status: 403 });
    }

    const { id } = await context.params;
    await notaPemesananService.deleteNotaPemesanan(session, id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Gagal menghapus Nota Pemesanan.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
