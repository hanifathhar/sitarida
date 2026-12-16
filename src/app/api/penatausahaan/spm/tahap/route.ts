import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  listSpmTahap,
  processSpmTahap,
  type SpmTahapStage,
} from "@/modules/penatausahaan/spm.service";

function isAuthorizedForStage(
  session: NonNullable<Awaited<ReturnType<typeof getSession>>>,
  stage: SpmTahapStage,
  mode: "read" | "write"
): boolean {
  const isDefaultRole =
    session.roleKode === "0" ||
    session.roleKode === "1" ||
    session.roleKode === "3" ||
    session.roleKode === "SUPERADMIN";
  if (isDefaultRole) return true;

  const perms = session.permissions || [];
  const map: Record<SpmTahapStage, string[]> = {
    PEMERIKSAAN:
      mode === "read"
        ? ["menu:penatausahaan:spm-pemeriksaan", "spm:pemeriksaan:read", "spm:pemeriksaan:write"]
        : ["spm:pemeriksaan:write"],
    VERIFIKASI:
      mode === "read"
        ? ["menu:penatausahaan:spm-verifikasi", "spm:verifikasi:read", "spm:verifikasi:write"]
        : ["spm:verifikasi:write"],
    PERSETUJUAN:
      mode === "read"
        ? ["menu:penatausahaan:spm-persetujuan", "spm:persetujuan:read", "spm:persetujuan:write"]
        : ["spm:persetujuan:write"],
  };

  return map[stage].some((p) => perms.includes(p));
}

function parseStage(raw: string | null): SpmTahapStage | null {
  if (raw === "PEMERIKSAAN" || raw === "VERIFIKASI" || raw === "PERSETUJUAN") {
    return raw;
  }
  return null;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const stage = parseStage(searchParams.get("stage"));
    if (!stage) {
      return NextResponse.json(
        { success: false, error: "Parameter stage tidak valid." },
        { status: 400 }
      );
    }

    if (!isAuthorizedForStage(session, stage, "read")) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki hak akses untuk tahap ini." },
        { status: 403 }
      );
    }

    const tahunAnggaran = session.tahunAnggaran || 2026;
    const kd_skpd = searchParams.get("kd_skpd") || undefined;
    const jenis_spm = searchParams.get("jenis_spm") || undefined;
    const statusFilter = searchParams.get("statusFilter") || undefined;
    const search = searchParams.get("q") || undefined;

    const data = await listSpmTahap({
      tahunAnggaran,
      stage,
      kd_skpd,
      jenis_spm,
      statusFilter,
      search,
    });

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (err: any) {
    console.error("GET /api/penatausahaan/spm/tahap error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Gagal memuat data tahap SPM." },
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

    const body = await req.json();
    const stage = parseStage(body?.stage);
    if (!stage) {
      return NextResponse.json(
        { success: false, error: "Parameter stage tidak valid." },
        { status: 400 }
      );
    }

    if (!isAuthorizedForStage(session, stage, "write")) {
      return NextResponse.json(
        { success: false, error: "Anda tidak memiliki hak akses untuk memproses tahap ini." },
        { status: 403 }
      );
    }

    const action = body?.action;
    if (action !== "APPROVE" && action !== "REJECT" && action !== "CANCEL") {
      return NextResponse.json(
        { success: false, error: "Aksi tidak valid." },
        { status: 400 }
      );
    }

    const updated = await processSpmTahap({
      id: String(body?.id || ""),
      stage,
      action,
      no_reg_pemeriksaan: body?.no_reg_pemeriksaan,
      tanggal: body?.tanggal,
      catatan: body?.catatan,
      actorNama: session.namaLengkap || session.username,
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (err: any) {
    console.error("POST /api/penatausahaan/spm/tahap error:", err);
    return NextResponse.json(
      { success: false, error: err?.message || "Gagal memproses tahap SPM." },
      { status: 400 }
    );
  }
}
