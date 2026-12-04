import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { validateRekeningSpmToCms } from "@/modules/penatausahaan/spm.service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const data = await validateRekeningSpmToCms(id);

    return NextResponse.json({
      success: true,
      message: data.message,
      data,
    });
  } catch (error: any) {
    console.error("POST /api/penatausahaan/spm/[id]/validasi-rekening error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Gagal memvalidasi rekening SPM ke CMS_WEB.",
      },
      { status: 400 }
    );
  }
}
