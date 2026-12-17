import { prisma } from "@/lib/prisma";
import { SessionPayload } from "@/lib/session";
import { buildActiveOpdWhere } from "@/lib/opd-filter";
import { getPejabatBudList } from "./sp2d.service";

export interface SaveSp2bPayload {
  id?: string;
  tahunAnggaran: number;
  no_sp2b: string;
  tgl_sp2b: string;
  sp3bId?: string | null;
  no_sp3b: string;
  tgl_sp3b?: string | null;
  opdId: string;
  kd_skpd: string;
  nm_skpd: string;
  unitKerjaId?: string | null;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  bulan?: number | null;
  tahap: string;
  pendapatan: number;
  belanja: number;
  jenis: string;
}

export function isSpbAuthorized(
  session: SessionPayload,
  mode: "read" | "write" | "verify" = "read"
): boolean {
  if (session.roleKode === "0" || session.roleKode === "SUPERADMIN") {
    return true;
  }

  const perms = session.permissions || [];
  const hasMenu =
    perms.includes("menu:penatausahaan:spb-pembuatan") ||
    perms.includes("menu:penatausahaan:spb-register");

  if (mode === "write") {
    if (perms.includes("spb:write")) return true;
    if (hasMenu && !perms.includes("spb:read")) return true;
    return false;
  }

  if (mode === "verify") {
    if (perms.includes("spb:verify") || perms.includes("spb:write")) return true;
    if (hasMenu && !perms.includes("spb:read")) return true;
    return false;
  }

  return (
    perms.includes("spb:read") ||
    perms.includes("spb:write") ||
    perms.includes("spb:verify") ||
    hasMenu
  );
}

export async function getSpbScopeData(session: SessionPayload) {
  const isSuperadmin =
    session.roleKode === "0" || session.roleKode === "SUPERADMIN";
  const isCrossOpd = isSuperadmin || session.isCrossOpd || session.roleKode === "3";

  const [opds, pejabatBudList] = await Promise.all([
    prisma.opd.findMany({
      where: buildActiveOpdWhere(
        session.tahunAnggaran,
        isCrossOpd ? undefined : { id: session.opdId || undefined }
      ),
      orderBy: { kd_skpd: "asc" },
      select: {
        id: true,
        kd_skpd: true,
        nm_skpd: true,
        singkatan: true,
      },
    }),
    getPejabatBudList(),
  ]);

  return {
    session: {
      userId: session.userId,
      username: session.username,
      namaLengkap: session.namaLengkap,
      roleKode: session.roleKode,
      roleNama: session.roleNama,
      isCrossOpd,
      opdId: session.opdId,
      tahunAnggaran: session.tahunAnggaran,
    },
    opds,
    pejabatBudList,
  };
}

export async function getSp3bAvailableForSp2b(params: {
  tahunAnggaran: number;
  kd_skpd?: string;
  jenis?: string;
  excludeSp2bId?: string;
}) {
  const { tahunAnggaran, kd_skpd, jenis, excludeSp2bId } = params;

  const where: any = {
    tahunAnggaran,
    ...(excludeSp2bId
      ? {
          OR: [
            { status: "0" },
            { sp2bList: { some: { id: excludeSp2bId } } },
          ],
        }
      : { status: "0" }),
  };

  if (kd_skpd && kd_skpd !== "ALL") {
    where.kd_skpd = kd_skpd;
  }

  if (jenis && jenis !== "ALL") {
    where.jenis = jenis.toUpperCase();
  }

  const rows = await prisma.trhsp3b.findMany({
    where,
    include: {
      rincianPendapatan: {
        orderBy: [{ kd_rek6: "asc" }],
      },
      rincianBelanja: {
        orderBy: [{ kd_sub_kegiatan: "asc" }, { kd_rek6: "asc" }],
      },
    },
    orderBy: [{ tgl_sp3b: "desc" }, { createdAt: "desc" }],
  });

  return rows.map((r) => ({
    id: r.id,
    no_sp3b: r.no_sp3b,
    tgl_sp3b: r.tgl_sp3b.toISOString().split("T")[0],
    opdId: r.opdId,
    kd_skpd: r.kd_skpd,
    nm_skpd: r.nm_skpd,
    unitKerjaId: r.unitKerjaId,
    kd_unit: r.kd_unit,
    nm_unit: r.nm_unit,
    keterangan: r.keterangan,
    bulan: r.bulan,
    tahap: r.tahap,
    pendapatan: Number(r.pendapatan) || 0,
    belanja: Number(r.belanja) || 0,
    jenis: r.jenis,
    status: r.status,
    rincianPendapatan: r.rincianPendapatan.map((p) => ({
      id: p.id,
      kd_sub_kegiatan: p.kd_sub_kegiatan || "",
      nm_sub_kegiatan: p.nm_sub_kegiatan || "",
      kd_rek6: p.kd_rek6,
      nm_rek6: p.nm_rek6,
      nilai: Number(p.nilai) || 0,
    })),
    rincianBelanja: r.rincianBelanja.map((b) => ({
      id: b.id,
      kd_sub_kegiatan: b.kd_sub_kegiatan,
      nm_sub_kegiatan: b.nm_sub_kegiatan,
      kd_rek6: b.kd_rek6,
      nm_rek6: b.nm_rek6,
      nilai: Number(b.nilai) || 0,
    })),
  }));
}

export async function getNextSp2bSequence(params: {
  tahunAnggaran: number;
  kd_unit?: string;
  kd_skpd?: string;
  jenis?: string;
}) {
  const rows = await prisma.trhsp2b.findMany({
    where: {
      tahunAnggaran: params.tahunAnggaran,
    },
    select: { no_sp2b: true },
  });

  let maxSeq = 0;
  for (const r of rows) {
    // Format: <nomor>/<KD_UNIT>/SPB/<jenis>/<TAHUN>
    const parts = r.no_sp2b.split("/");
    if (parts.length >= 1) {
      const num = parseInt(parts[0], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  const nextSeq = maxSeq + 1;
  const padded = String(nextSeq).padStart(5, "0");
  const kdUnit = (params.kd_unit || params.kd_skpd || "0.00.0.00.0.00.00.0000").trim();
  const jenis = (params.jenis || "JKN").toUpperCase();
  const generatedNo = `${padded}/${kdUnit}/SPB/${jenis}/${params.tahunAnggaran}`;

  return { nextSeq, generatedNo };
}

export async function listSp2b(params: {
  tahunAnggaran: number;
  opdId?: string;
  kd_skpd?: string;
  jenis?: string;
  tahap?: string;
  bulan?: number;
  verif?: string;
  q?: string;
}) {
  const { tahunAnggaran, opdId, kd_skpd, jenis, tahap, bulan, verif, q } = params;

  const where: any = {
    tahunAnggaran,
  };

  if (opdId && opdId !== "ALL") where.opdId = opdId;
  if (kd_skpd && kd_skpd !== "ALL") where.kd_skpd = kd_skpd;
  if (jenis && jenis !== "ALL") where.jenis = jenis.toUpperCase();
  if (tahap && tahap !== "ALL") where.tahap = tahap;
  if (bulan) where.bulan = bulan;
  if (verif && verif !== "ALL") where.verif = verif;

  if (q && q.trim()) {
    const query = q.trim();
    where.OR = [
      { no_sp2b: { contains: query, mode: "insensitive" } },
      { no_sp3b: { contains: query, mode: "insensitive" } },
      { nm_skpd: { contains: query, mode: "insensitive" } },
      { nm_unit: { contains: query, mode: "insensitive" } },
      { keterangan: { contains: query, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.trhsp2b.findMany({
    where,
    include: {
      sp3b: {
        include: {
          rincianPendapatan: {
            orderBy: [{ kd_rek6: "asc" }],
          },
          rincianBelanja: {
            orderBy: [{ kd_sub_kegiatan: "asc" }, { kd_rek6: "asc" }],
          },
        },
      },
    },
    orderBy: [{ tgl_sp2b: "desc" }, { createdAt: "desc" }],
  });

  let totalPendapatan = 0;
  let totalBelanja = 0;
  let countVerified = 0;

  const items = rows.map((r) => {
    const pend = Number(r.pendapatan) || 0;
    const bel = Number(r.belanja) || 0;
    totalPendapatan += pend;
    totalBelanja += bel;
    if (r.verif === "1") countVerified += 1;

    return {
      id: r.id,
      tahunAnggaran: r.tahunAnggaran,
      no_sp2b: r.no_sp2b,
      tgl_sp2b: r.tgl_sp2b.toISOString().split("T")[0],
      sp3bId: r.sp3bId,
      no_sp3b: r.no_sp3b,
      tgl_sp3b: r.tgl_sp3b ? r.tgl_sp3b.toISOString().split("T")[0] : null,
      opdId: r.opdId,
      kd_skpd: r.kd_skpd,
      nm_skpd: r.nm_skpd,
      unitKerjaId: r.unitKerjaId,
      kd_unit: r.kd_unit,
      nm_unit: r.nm_unit,
      keterangan: r.keterangan,
      bulan: r.bulan,
      tahap: r.tahap,
      pendapatan: pend,
      belanja: bel,
      jenis: r.jenis,
      verif: r.verif,
      tgl_verif: r.tgl_verif ? r.tgl_verif.toISOString().split("T")[0] : null,
      verifikatorNama: r.verifikatorNama,
      rincianPendapatan: (r.sp3b?.rincianPendapatan || []).map((p) => ({
        id: p.id,
        kd_sub_kegiatan: p.kd_sub_kegiatan || "",
        nm_sub_kegiatan: p.nm_sub_kegiatan || "",
        kd_rek6: p.kd_rek6,
        nm_rek6: p.nm_rek6,
        nilai: Number(p.nilai) || 0,
      })),
      rincianBelanja: (r.sp3b?.rincianBelanja || []).map((b) => ({
        id: b.id,
        kd_sub_kegiatan: b.kd_sub_kegiatan,
        nm_sub_kegiatan: b.nm_sub_kegiatan,
        kd_rek6: b.kd_rek6,
        nm_rek6: b.nm_rek6,
        nilai: Number(b.nilai) || 0,
      })),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  });

  return {
    items,
    summary: {
      count: items.length,
      countVerified,
      countUnverified: items.length - countVerified,
      totalPendapatan,
      totalBelanja,
    },
  };
}

export async function saveSp2b(payload: SaveSp2bPayload) {
  const {
    id,
    tahunAnggaran,
    no_sp2b,
    tgl_sp2b,
    sp3bId,
    no_sp3b,
    tgl_sp3b,
    opdId,
    kd_skpd,
    nm_skpd,
    unitKerjaId,
    kd_unit,
    nm_unit,
    keterangan,
    bulan,
    tahap,
    pendapatan,
    belanja,
    jenis,
  } = payload;

  if (!no_sp2b || !no_sp2b.trim()) {
    throw new Error("Nomor SPB (no_sp2b) wajib diisi.");
  }
  if (!tgl_sp2b) {
    throw new Error("Tanggal SPB wajib diisi.");
  }
  if (!no_sp3b || !no_sp3b.trim()) {
    throw new Error("Dokumen SP3B asal wajib dipilih.");
  }
  if (!opdId || !kd_skpd || !nm_skpd) {
    throw new Error("OPD wajib dipilih.");
  }

  const trimmedNo = no_sp2b.trim();
  const parsedTglSp2b = new Date(tgl_sp2b);
  const parsedTglSp3b = tgl_sp3b ? new Date(tgl_sp3b) : null;

  if (id) {
    const existing = await prisma.trhsp2b.findUnique({
      where: { id },
      select: { id: true, verif: true },
    });
    if (!existing) {
      throw new Error("Dokumen SPB tidak ditemukan.");
    }
    if (existing.verif === "1") {
      throw new Error(
        "Dokumen SPB sudah diverifikasi (verif = 1) sehingga tidak dapat diubah."
      );
    }

    const dup = await prisma.trhsp2b.findFirst({
      where: { tahunAnggaran, no_sp2b: trimmedNo, id: { not: id } },
      select: { id: true },
    });
    if (dup) {
      throw new Error(`Nomor SPB "${trimmedNo}" sudah digunakan.`);
    }

    return prisma.trhsp2b.update({
      where: { id },
      data: {
        no_sp2b: trimmedNo,
        tgl_sp2b: parsedTglSp2b,
        keterangan: keterangan?.trim() || null,
        bulan: bulan || parsedTglSp2b.getMonth() + 1,
        tahap: String(tahap || "1"),
      },
    });
  }

  // Validasi SP3B asal belum pernah dibuatkan SPB
  if (sp3bId) {
    const sp3b = await prisma.trhsp3b.findUnique({
      where: { id: sp3bId },
      select: { id: true, status: true, no_sp3b: true },
    });
    if (!sp3b) {
      throw new Error("Dokumen SP3B asal tidak ditemukan.");
    }
    if (sp3b.status === "1") {
      throw new Error(
        `Dokumen SP3B "${sp3b.no_sp3b}" sudah pernah diproses menjadi SPB.`
      );
    }
  }

  const dup = await prisma.trhsp2b.findFirst({
    where: { tahunAnggaran, no_sp2b: trimmedNo },
    select: { id: true },
  });
  if (dup) {
    throw new Error(`Nomor SPB "${trimmedNo}" sudah terdaftar.`);
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.trhsp2b.create({
      data: {
        tahunAnggaran,
        no_sp2b: trimmedNo,
        tgl_sp2b: parsedTglSp2b,
        sp3bId: sp3bId || null,
        no_sp3b: no_sp3b.trim(),
        tgl_sp3b: parsedTglSp3b,
        opdId,
        kd_skpd,
        nm_skpd,
        unitKerjaId: unitKerjaId || null,
        kd_unit: kd_unit || null,
        nm_unit: nm_unit || null,
        keterangan: keterangan?.trim() || null,
        bulan: bulan || parsedTglSp2b.getMonth() + 1,
        tahap: String(tahap || "1"),
        pendapatan: Number(pendapatan) || 0,
        belanja: Number(belanja) || 0,
        jenis: (jenis || "JKN").toUpperCase(),
        verif: "0",
      },
    });

    if (sp3bId) {
      await tx.trhsp3b.update({
        where: { id: sp3bId },
        data: { status: "1" },
      });
    }

    return created;
  });
}

export async function verifySp2b(params: {
  id: string;
  verif: "0" | "1";
  actorNama: string;
}) {
  const existing = await prisma.trhsp2b.findUnique({
    where: { id: params.id },
    select: { id: true },
  });
  if (!existing) {
    throw new Error("Dokumen SPB tidak ditemukan.");
  }

  return prisma.trhsp2b.update({
    where: { id: params.id },
    data: {
      verif: params.verif,
      tgl_verif: params.verif === "1" ? new Date() : null,
      verifikatorNama: params.verif === "1" ? params.actorNama : null,
    },
  });
}

export async function deleteSp2b(id: string) {
  const existing = await prisma.trhsp2b.findUnique({
    where: { id },
    select: { id: true, verif: true, sp3bId: true },
  });
  if (!existing) {
    throw new Error("Dokumen SPB tidak ditemukan.");
  }
  if (existing.verif === "1") {
    throw new Error(
      "Dokumen SPB sudah diverifikasi (verif = 1). Batalkan verifikasi terlebih dahulu sebelum menghapus."
    );
  }

  return prisma.$transaction(async (tx) => {
    await tx.trhsp2b.delete({ where: { id } });

    if (existing.sp3bId) {
      await tx.trhsp3b.update({
        where: { id: existing.sp3bId },
        data: { status: "0" },
      });
    }
  });
}
