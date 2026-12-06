import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { changeOwnPassword } from "@/modules/auth/auth.service";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const ipAddress =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      undefined;
    const userAgent = req.headers.get("user-agent") || undefined;

    await changeOwnPassword(
      session,
      {
        currentPassword: String(body.currentPassword || ""),
        newPassword: String(body.newPassword || ""),
        confirmPassword: String(body.confirmPassword || ""),
      },
      { ipAddress, userAgent }
    );

    return NextResponse.json({
      success: true,
      message: "Password berhasil diperbarui.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Gagal memperbarui password." },
      { status: 400 }
    );
  }
}
