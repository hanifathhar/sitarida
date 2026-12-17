import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  deleteSp3b,
  getSp3bDetail,
  isSp3bAuthorized,
} from "@/modules/penatausahaan/sp3b.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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
        { success: false, error: "Akses ditolak ke detail SP3B." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const data = await getSp3bDetail(id);
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error("GET /api/penatausahaan/sp3b/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Dokumen SP3B tidak ditemukan" },
      { status: 404 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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
        { success: false, error: "Anda tidak memiliki izin untuk menghapus SP3B." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    await deleteSp3b(id);

    return NextResponse.json({
      success: true,
      message: "Dokumen SP3B berhasil dihapus.",
    });
  } catch (error: any) {
    console.error("DELETE /api/penatausahaan/sp3b/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menghapus SP3B" },
      { status: 400 }
    );
  }
}
