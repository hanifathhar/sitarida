import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { deleteSp2b, isSpbAuthorized } from "@/modules/penatausahaan/sp2b.service";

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

    if (!isSpbAuthorized(session, "write")) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki izin menghapus SPB." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    await deleteSp2b(id);

    return NextResponse.json({
      success: true,
      message: "Dokumen SPB berhasil dihapus dan status SP3B dikembalikan ke 0.",
    });
  } catch (error: any) {
    console.error("DELETE /api/penatausahaan/spb/[id] error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Gagal menghapus SPB" },
      { status: 400 }
    );
  }
}
