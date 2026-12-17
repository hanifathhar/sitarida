import { prisma } from "@/lib/prisma";
import { SessionPayload } from "@/lib/session";
import { buildActiveOpdWhere } from "@/lib/opd-filter";

export const SP3B_JENIS_OPTIONS = ["JKN", "BOK", "BOS"] as const;
export const SP3B_TAHAP_OPTIONS = ["1", "2", "3", "4"] as const;

export interface Sp3bPendapatanInput {
  kd_sub_kegiatan?: string | null;
  nm_sub_kegiatan?: string | null;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
}

export interface Sp3bBelanjaInput {
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
}

export interface SaveSp3bPayload {
  id?: string;
  tahunAnggaran: number;
  no_sp3b: string;
  tgl_sp3b: string;
  opdId: string;
  kd_skpd: string;
  nm_skpd: string;
  unitKerjaId?: string | null;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  bulan?: number | null;
  tahap: string;
  jenis: string;
  status?: string;
  rincianPendapatan: Sp3bPendapatanInput[];
  rincianBelanja: Sp3bBelanjaInput[];
}

export function isSp3bAuthorized(
  session: SessionPayload,
  mode: "read" | "write" = "read"
): boolean {
  if (session.roleKode === "0" || session.roleKode === "SUPERADMIN") {
    return true;
  }

  const perms = session.permissions || [];
  if (mode === "write") {
    if (perms.includes("sp3b:write")) return true;
    // Jika hanya diberi akses menu tanpa pembatasan read-only eksplisit
    if (perms.includes("menu:penatausahaan:sp3b") && !perms.includes("sp3b:read")) {
      return true;
    }
    return false;
  }

  return (
    perms.includes("sp3b:read") ||
    perms.includes("sp3b:write") ||
    perms.includes("menu:penatausahaan:sp3b")
  );
}

export async function getSp3bScopeData(session: SessionPayload) {
  const isSuperadmin =
    session.roleKode === "0" || session.roleKode === "SUPERADMIN";
  const isCrossOpd = isSuperadmin || session.isCrossOpd;

  const opds = await prisma.opd.findMany({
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
      kepalaNama: true,
      kepalaNip: true,
      kepalaJabatan: true,
    },
  });

  const units = await prisma.unitKerja.findMany({
    where: {
      isActive: true,
      ...(isCrossOpd
        ? {}
        : {
            opdId: session.opdId || undefined,
            ...(session.unitKerjaId ? { id: session.unitKerjaId } : {}),
          }),
    },
    orderBy: { kd_unit: "asc" },
    select: {
      id: true,
      opdId: true,
      kd_unit: true,
      nm_unit: true,
      kepalaNama: true,
      kepalaNip: true,
    },
  });

  return {
    session: {
      userId: session.userId,
      username: session.username,
      namaLengkap: session.namaLengkap,
      roleKode: session.roleKode,
      roleNama: session.roleNama,
      isCrossOpd,
      opdId: session.opdId,
      unitKerjaId: session.unitKerjaId,
      tahunAnggaran: session.tahunAnggaran,
    },
    opds,
    units,
  };
}

export async function listSp3bByScope(params: {
  tahunAnggaran: number;
  opdId: string;
  unitKerjaId?: string;
  jenis?: string;
  status?: string;
  search?: string;
}) {
  const { tahunAnggaran, opdId, unitKerjaId, jenis, status, search } = params;

  const where: any = {
    tahunAnggaran,
    opdId,
  };

  if (unitKerjaId && unitKerjaId !== "ALL") {
    where.unitKerjaId = unitKerjaId;
  }

  if (jenis && jenis !== "ALL") {
    where.jenis = jenis.toUpperCase();
  }

  if (status && status !== "ALL") {
    where.status = status;
  }

  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { no_sp3b: { contains: q, mode: "insensitive" } },
      { keterangan: { contains: q, mode: "insensitive" } },
      { nm_unit: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.trhsp3b.findMany({
    where,
    include: {
      _count: {
        select: {
          rincianPendapatan: true,
          rincianBelanja: true,
        },
      },
    },
    orderBy: [{ tgl_sp3b: "desc" }, { createdAt: "desc" }],
  });

  let totalPendapatan = 0;
  let totalBelanja = 0;

  const items = rows.map((r) => {
    const pend = Number(r.pendapatan) || 0;
    const bel = Number(r.belanja) || 0;
    totalPendapatan += pend;
    totalBelanja += bel;

    return {
      id: r.id,
      tahunAnggaran: r.tahunAnggaran,
      no_sp3b: r.no_sp3b,
      tgl_sp3b: r.tgl_sp3b.toISOString().split("T")[0],
      kd_skpd: r.kd_skpd,
      nm_skpd: r.nm_skpd,
      opdId: r.opdId,
      kd_unit: r.kd_unit,
      nm_unit: r.nm_unit,
      unitKerjaId: r.unitKerjaId,
      keterangan: r.keterangan,
      bulan: r.bulan,
      tahap: r.tahap,
      pendapatan: pend,
      belanja: bel,
      jenis: r.jenis,
      status: r.status,
      pendapatanCount: r._count.rincianPendapatan,
      belanjaCount: r._count.rincianBelanja,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  });

  return {
    items,
    summary: {
      count: items.length,
      totalPendapatan,
      totalBelanja,
    },
  };
}

export async function getSp3bDetail(id: string) {
  const sp3b = await prisma.trhsp3b.findUnique({
    where: { id },
    include: {
      rincianPendapatan: {
        orderBy: [{ kd_rek6: "asc" }],
      },
      rincianBelanja: {
        orderBy: [{ kd_sub_kegiatan: "asc" }, { kd_rek6: "asc" }],
      },
    },
  });

  if (!sp3b) {
    throw new Error("Dokumen SP3B tidak ditemukan.");
  }

  return {
    id: sp3b.id,
    tahunAnggaran: sp3b.tahunAnggaran,
    no_sp3b: sp3b.no_sp3b,
    tgl_sp3b: sp3b.tgl_sp3b.toISOString().split("T")[0],
    kd_skpd: sp3b.kd_skpd,
    nm_skpd: sp3b.nm_skpd,
    opdId: sp3b.opdId,
    kd_unit: sp3b.kd_unit,
    nm_unit: sp3b.nm_unit,
    unitKerjaId: sp3b.unitKerjaId,
    keterangan: sp3b.keterangan,
    bulan: sp3b.bulan,
    tahap: sp3b.tahap,
    pendapatan: Number(sp3b.pendapatan) || 0,
    belanja: Number(sp3b.belanja) || 0,
    jenis: sp3b.jenis,
    status: sp3b.status,
    rincianPendapatan: sp3b.rincianPendapatan.map((p) => ({
      id: p.id,
      kd_sub_kegiatan: p.kd_sub_kegiatan || "",
      nm_sub_kegiatan: p.nm_sub_kegiatan || "",
      kd_rek6: p.kd_rek6,
      nm_rek6: p.nm_rek6,
      nilai: Number(p.nilai) || 0,
    })),
    rincianBelanja: sp3b.rincianBelanja.map((b) => ({
      id: b.id,
      kd_sub_kegiatan: b.kd_sub_kegiatan,
      nm_sub_kegiatan: b.nm_sub_kegiatan,
      kd_rek6: b.kd_rek6,
      nm_rek6: b.nm_rek6,
      nilai: Number(b.nilai) || 0,
    })),
  };
}

export async function getNextSp3bSequence(params: {
  tahunAnggaran: number;
  kd_skpd: string;
  kd_unit?: string | null;
  jenis?: string;
}) {
  const rows = await prisma.trhsp3b.findMany({
    where: {
      tahunAnggaran: params.tahunAnggaran,
      kd_skpd: params.kd_skpd,
    },
    select: { no_sp3b: true },
  });

  let maxSeq = 0;
  for (const r of rows) {
    // Format: 900/<nomor>/<KD_UNIT>/SP3B/<jenis>/<TAHUN>
    const parts = r.no_sp3b.split("/");
    if (parts.length >= 2 && parts[0] === "900") {
      const num = parseInt(parts[1], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  const nextSeq = maxSeq + 1;
  const padded = String(nextSeq).padStart(5, "0");
  const kdUnit = (params.kd_unit || params.kd_skpd).trim();
  const jenis = (params.jenis || "JKN").toUpperCase();
  const generatedNo = `900/${padded}/${kdUnit}/SP3B/${jenis}/${params.tahunAnggaran}`;

  return { nextSeq, generatedNo };
}

export async function getPendapatanReferensiForSp3b(params: {
  tahunAnggaran: number;
  kd_skpd: string;
  kd_unit?: string | null;
  q?: string;
}) {
  const { tahunAnggaran, kd_skpd, kd_unit, q } = params;

  const whereRek: any = {
    isActive: true,
    kd_rek6: { startsWith: "4" },
  };
  if (q && q.trim()) {
    const query = q.trim();
    whereRek.OR = [
      { kd_rek6: { contains: query, mode: "insensitive" } },
      { nm_rek6: { contains: query, mode: "insensitive" } },
    ];
  }

  const [rekeningList, subKegiatanList] = await Promise.all([
    prisma.msRek6.findMany({
      where: whereRek,
      orderBy: { kd_rek6: "asc" },
      select: {
        id: true,
        kd_rek6: true,
        nm_rek6: true,
      },
    }),
    prisma.trskpd.findMany({
      where: {
        tahunAnggaran,
        kd_skpd,
        ...(kd_unit ? { OR: [{ kd_unit }, { kd_unit: null }] } : {}),
      },
      orderBy: { kd_sub_kegiatan: "asc" },
      select: {
        kd_sub_kegiatan: true,
        nm_sub_kegiatan: true,
      },
      distinct: ["kd_sub_kegiatan"],
    }),
  ]);

  return {
    rekeningList,
    subKegiatanList,
  };
}

export async function getBelanjaReferensiForSp3b(params: {
  tahunAnggaran: number;
  kd_skpd: string;
  kd_unit?: string | null;
  excludeSp3bId?: string | null;
}) {
  const { tahunAnggaran, kd_skpd, kd_unit, excludeSp3bId } = params;

  const drkaRows = await prisma.trdrka.findMany({
    where: {
      tahunAnggaran,
      kd_skpd,
      kd_rek6: { startsWith: "5" },
      ...(kd_unit ? { OR: [{ kd_unit }, { kd_unit: null }] } : {}),
    },
    orderBy: [{ kd_sub_kegiatan: "asc" }, { kd_rek6: "asc" }],
  });

  const sp3bLaluRows = await prisma.trdsp3bBelanja.findMany({
    where: {
      tahunAnggaran,
      kd_skpd,
      ...(excludeSp3bId ? { sp3bId: { not: excludeSp3bId } } : {}),
    },
    select: {
      kd_sub_kegiatan: true,
      kd_rek6: true,
      nilai: true,
    },
  });

  const laluMap = new Map<string, number>();
  for (const r of sp3bLaluRows) {
    const key = `${r.kd_sub_kegiatan}_${r.kd_rek6}`;
    laluMap.set(key, (laluMap.get(key) || 0) + (Number(r.nilai) || 0));
  }

  return drkaRows.map((r) => {
    const nilaiAwal = Number(r.nilai) || 0;
    const nilaiUbah = Number(r.nilai_ubah) || 0;
    const pagu = nilaiUbah > 0 ? nilaiUbah : nilaiAwal;
    const key = `${r.kd_sub_kegiatan}_${r.kd_rek6}`;
    const realisasiLalu = laluMap.get(key) || 0;
    const sisaPagu = Math.max(0, pagu - realisasiLalu);

    return {
      kd_sub_kegiatan: r.kd_sub_kegiatan,
      nm_sub_kegiatan: r.nm_sub_kegiatan,
      kd_rek6: r.kd_rek6,
      nm_rek6: r.nm_rek6,
      pagu,
      realisasiLalu,
      sisaPagu,
    };
  });
}

export async function saveSp3b(payload: SaveSp3bPayload) {
  const {
    id,
    tahunAnggaran,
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
    jenis,
    status,
    rincianPendapatan,
    rincianBelanja,
  } = payload;

  if (!no_sp3b || !no_sp3b.trim()) {
    throw new Error("Nomor SP3B wajib diisi.");
  }
  if (!tgl_sp3b) {
    throw new Error("Tanggal SP3B wajib diisi.");
  }
  if (!opdId || !kd_skpd || !nm_skpd) {
    throw new Error("OPD wajib dipilih.");
  }

  const normJenis = (jenis || "").toUpperCase().trim();
  if (!SP3B_JENIS_OPTIONS.includes(normJenis as any)) {
    throw new Error("Jenis SP3B harus JKN, BOK, atau BOS.");
  }

  const normTahap = String(tahap || "").trim();
  if (!SP3B_TAHAP_OPTIONS.includes(normTahap as any)) {
    throw new Error("Tahap SP3B harus 1, 2, 3, atau 4.");
  }

  const cleanPendapatan = (rincianPendapatan || []).filter(
    (r) => r.kd_rek6 && Number(r.nilai) > 0
  );
  const cleanBelanja = (rincianBelanja || []).filter(
    (r) => r.kd_sub_kegiatan && r.kd_rek6 && Number(r.nilai) > 0
  );

  if (cleanPendapatan.length === 0 && cleanBelanja.length === 0) {
    throw new Error(
      "Minimal harus mengisi salah satu rincian Pendapatan atau Belanja dengan nilai > 0."
    );
  }

  const totalPendapatan = cleanPendapatan.reduce(
    (sum, r) => sum + (Number(r.nilai) || 0),
    0
  );
  const totalBelanja = cleanBelanja.reduce(
    (sum, r) => sum + (Number(r.nilai) || 0),
    0
  );

  const parsedDate = new Date(tgl_sp3b);
  const resolvedBulan = bulan || parsedDate.getMonth() + 1;
  const trimmedNo = no_sp3b.trim();

  if (id) {
    const existing = await prisma.trhsp3b.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new Error("Dokumen SP3B tidak ditemukan.");
    }
    if (existing.status === "1") {
      throw new Error(
        "Dokumen SP3B ini sudah diproses SP2B (status 1) sehingga tidak dapat diubah."
      );
    }

    const dup = await prisma.trhsp3b.findFirst({
      where: {
        tahunAnggaran,
        no_sp3b: trimmedNo,
        id: { not: id },
      },
      select: { id: true },
    });
    if (dup) {
      throw new Error(`Nomor SP3B "${trimmedNo}" sudah digunakan.`);
    }

    return prisma.$transaction(async (tx) => {
      await tx.trdsp3bPendapatan.deleteMany({ where: { sp3bId: id } });
      await tx.trdsp3bBelanja.deleteMany({ where: { sp3bId: id } });

      return tx.trhsp3b.update({
        where: { id },
        data: {
          tahunAnggaran,
          no_sp3b: trimmedNo,
          tgl_sp3b: parsedDate,
          opdId,
          kd_skpd,
          nm_skpd,
          unitKerjaId: unitKerjaId || null,
          kd_unit: kd_unit || null,
          nm_unit: nm_unit || null,
          keterangan: keterangan?.trim() || null,
          bulan: resolvedBulan,
          tahap: normTahap,
          pendapatan: totalPendapatan,
          belanja: totalBelanja,
          jenis: normJenis,
          status: status === "1" ? "1" : "0",
          rincianPendapatan: {
            create: cleanPendapatan.map((p) => ({
              tahunAnggaran,
              no_sp3b: trimmedNo,
              tgl_sp3b: parsedDate,
              kd_skpd,
              nm_skpd,
              kd_unit: kd_unit || null,
              nm_unit: nm_unit || null,
              kd_sub_kegiatan: p.kd_sub_kegiatan || null,
              nm_sub_kegiatan: p.nm_sub_kegiatan || null,
              kd_rek6: p.kd_rek6,
              nm_rek6: p.nm_rek6,
              nilai: Number(p.nilai) || 0,
            })),
          },
          rincianBelanja: {
            create: cleanBelanja.map((b) => ({
              tahunAnggaran,
              no_sp3b: trimmedNo,
              tgl_sp3b: parsedDate,
              kd_skpd,
              nm_skpd,
              kd_unit: kd_unit || null,
              nm_unit: nm_unit || null,
              kd_sub_kegiatan: b.kd_sub_kegiatan,
              nm_sub_kegiatan: b.nm_sub_kegiatan,
              kd_rek6: b.kd_rek6,
              nm_rek6: b.nm_rek6,
              nilai: Number(b.nilai) || 0,
            })),
          },
        },
      });
    });
  }

  const dup = await prisma.trhsp3b.findFirst({
    where: { tahunAnggaran, no_sp3b: trimmedNo },
    select: { id: true },
  });
  if (dup) {
    throw new Error(`Nomor SP3B "${trimmedNo}" sudah terdaftar.`);
  }

  return prisma.trhsp3b.create({
    data: {
      tahunAnggaran,
      no_sp3b: trimmedNo,
      tgl_sp3b: parsedDate,
      opdId,
      kd_skpd,
      nm_skpd,
      unitKerjaId: unitKerjaId || null,
      kd_unit: kd_unit || null,
      nm_unit: nm_unit || null,
      keterangan: keterangan?.trim() || null,
      bulan: resolvedBulan,
      tahap: normTahap,
      pendapatan: totalPendapatan,
      belanja: totalBelanja,
      jenis: normJenis,
      status: "0",
      rincianPendapatan: {
        create: cleanPendapatan.map((p) => ({
          tahunAnggaran,
          no_sp3b: trimmedNo,
          tgl_sp3b: parsedDate,
          kd_skpd,
          nm_skpd,
          kd_unit: kd_unit || null,
          nm_unit: nm_unit || null,
          kd_sub_kegiatan: p.kd_sub_kegiatan || null,
          nm_sub_kegiatan: p.nm_sub_kegiatan || null,
          kd_rek6: p.kd_rek6,
          nm_rek6: p.nm_rek6,
          nilai: Number(p.nilai) || 0,
        })),
      },
      rincianBelanja: {
        create: cleanBelanja.map((b) => ({
          tahunAnggaran,
          no_sp3b: trimmedNo,
          tgl_sp3b: parsedDate,
          kd_skpd,
          nm_skpd,
          kd_unit: kd_unit || null,
          nm_unit: nm_unit || null,
          kd_sub_kegiatan: b.kd_sub_kegiatan,
          nm_sub_kegiatan: b.nm_sub_kegiatan,
          kd_rek6: b.kd_rek6,
          nm_rek6: b.nm_rek6,
          nilai: Number(b.nilai) || 0,
        })),
      },
    },
  });
}

export async function deleteSp3b(id: string) {
  const existing = await prisma.trhsp3b.findUnique({
    where: { id },
    select: { id: true, status: true },
  });
  if (!existing) {
    throw new Error("Dokumen SP3B tidak ditemukan.");
  }
  if (existing.status === "1") {
    throw new Error(
      "Dokumen SP3B sudah diproses SP2B (status 1) sehingga tidak dapat dihapus."
    );
  }

  return prisma.trhsp3b.delete({
    where: { id },
  });
}
