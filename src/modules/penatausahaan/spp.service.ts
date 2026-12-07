import { prisma } from "@/lib/prisma";
import { buildActiveOpdWhere } from "@/lib/opd-filter";
import { SessionPayload } from "@/lib/session";

export interface SppFilterParams {
  tahunAnggaran: number;
  opdId: string;
  unitKerjaId?: string | null;
  jenisSpp?: string;
  search?: string;
  status?: string;
}

export interface SppRincianPayload {
  id?: string;
  kd_program: string;
  nm_program: string;
  kd_kegiatan: string;
  nm_kegiatan: string;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
  sumberDana?: string | null;
  kwitansiId?: string | null;
}

export interface SaveSppPayload {
  id?: string;
  tahunAnggaran: number;
  no_spp: string;
  tgl_spp: string;
  opdId: string;
  unitKerjaId?: string | null;
  jenis_spp: string;
  bulan?: number | null;
  keperluan: string;
  no_spd?: string | null;
  tgl_spd?: string | null;
  no_lpj?: string | null;
  nama_penerima?: string | null;
  bank_penerima?: string | null;
  rek_penerima?: string | null;
  npwp_penerima?: string | null;
  bendaharaNama?: string | null;
  bendaharaNip?: string | null;
  kasubagNama?: string | null;
  kasubagNip?: string | null;
  kasubagJabatan?: string | null;
  pptkNama?: string | null;
  pptkNip?: string | null;
  paKpaNama?: string | null;
  paKpaNip?: string | null;
  status?: string;
  keterangan?: string | null;
  rincian: SppRincianPayload[];
}

export async function getSppScopeData(session: SessionPayload) {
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
      nama_penerima: true,
      bank_penerima: true,
      rek_penerima: true,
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
    },
    opds,
    units,
  };
}

export async function listSppByScope(params: SppFilterParams) {
  const { tahunAnggaran, opdId, unitKerjaId, jenisSpp, search, status } =
    params;

  const where: any = {
    tahunAnggaran,
    opdId,
  };

  if (unitKerjaId) {
    where.unitKerjaId = unitKerjaId;
  }

  if (jenisSpp && jenisSpp !== "ALL") {
    const variants = [
      jenisSpp,
      jenisSpp.replace(/_/g, "-"),
      jenisSpp.replace(/-/g, "_"),
    ];
    where.jenis_spp = { in: Array.from(new Set(variants)) };
  }

  if (status && status !== "ALL") {
    if (status === "TELAH DIBUAT SPM") {
      where.OR = [
        { status: "TELAH DIBUAT SPM" },
        { spmList: { some: {} } },
      ];
    } else if (status === "DIAJUKAN") {
      where.status = "DIAJUKAN";
      where.spmList = { none: {} };
    } else {
      where.status = status;
    }
  }

  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { no_spp: { contains: q, mode: "insensitive" } },
      { keperluan: { contains: q, mode: "insensitive" } },
      { no_spd: { contains: q, mode: "insensitive" } },
      { nama_penerima: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.trhspp.findMany({
    where,
    orderBy: [{ tgl_spp: "desc" }, { no_spp: "desc" }],
    include: {
      _count: {
        select: { rincian: true },
      },
      spmList: {
        select: {
          id: true,
          no_spm: true,
          tgl_spm: true,
          status: true,
        },
      },
    },
  });

  let totalNilai = 0;
  const items = rows.map((r) => {
    const val = Number(r.nilai) || 0;
    totalNilai += val;
    const spmDoc = r.spmList && r.spmList.length > 0 ? r.spmList[0] : null;
    const isLocked = r.status === "TELAH DIBUAT SPM" || Boolean(spmDoc);
    const finalStatus = isLocked ? "TELAH DIBUAT SPM" : r.status;

    return {
      id: r.id,
      tahunAnggaran: r.tahunAnggaran,
      no_spp: r.no_spp,
      tgl_spp: r.tgl_spp.toISOString().split("T")[0],
      kd_skpd: r.kd_skpd,
      nm_skpd: r.nm_skpd,
      kd_unit: r.kd_unit,
      nm_unit: r.nm_unit,
      opdId: r.opdId,
      unitKerjaId: r.unitKerjaId,
      jenis_spp: r.jenis_spp,
      bulan: r.bulan,
      keperluan: r.keperluan,
      nilai: val,
      no_spd: r.no_spd,
      tgl_spd: r.tgl_spd ? r.tgl_spd.toISOString().split("T")[0] : null,
      nama_penerima: r.nama_penerima,
      bank_penerima: r.bank_penerima,
      rek_penerima: r.rek_penerima,
      npwp_penerima: r.npwp_penerima,
      bendaharaNama: r.bendaharaNama,
      bendaharaNip: r.bendaharaNip,
      kasubagNama: r.kasubagNama || r.pptkNama || null,
      kasubagNip: r.kasubagNip || r.pptkNip || null,
      kasubagJabatan: r.kasubagJabatan || "Kasubag Keuangan",
      pptkNama: r.pptkNama || r.kasubagNama || null,
      pptkNip: r.pptkNip || r.kasubagNip || null,
      paKpaNama: r.paKpaNama,
      paKpaNip: r.paKpaNip,
      status: finalStatus,
      isLocked,
      spmId: spmDoc?.id || null,
      spmNo: spmDoc?.no_spm || null,
      spmTgl: spmDoc?.tgl_spm ? spmDoc.tgl_spm.toISOString().split("T")[0] : null,
      keterangan: r.keterangan,
      rekeningCount: r._count.rincian,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  });

  return {
    totalItems: items.length,
    totalNilai,
    items,
  };
}

export async function getSppDetail(id: string) {
  const spp = await prisma.trhspp.findUnique({
    where: { id },
    include: {
      rincian: {
        orderBy: [
          { kd_sub_kegiatan: "asc" },
          { kd_rek6: "asc" },
        ],
      },
      spmList: {
        select: {
          id: true,
          no_spm: true,
          tgl_spm: true,
          status: true,
        },
      },
      opd: {
        select: {
          id: true,
          kd_skpd: true,
          nm_skpd: true,
          kd_urusan: true,
          nm_urusan: true,
          kepalaNama: true,
          kepalaNip: true,
          kepalaJabatan: true,
        },
      },
    },
  });

  if (!spp) return null;

  // 1. Ambil Total Pagu Belanja DPA (Akun 5) dari trdrka
  const dpaAgg = await prisma.trdrka.aggregate({
    where: {
      kd_skpd: spp.kd_skpd,
      tahunAnggaran: spp.tahunAnggaran,
      kd_rek6: { startsWith: "5" },
    },
    _sum: {
      nilai: true,
    },
  });
  const totalDpa = Number(dpaAgg._sum.nilai) || 0;

  // 2. Ambil daftar SPD yang terbit
  const spdList = await getSpdTerbitList({
    tahunAnggaran: spp.tahunAnggaran,
    kd_skpd: spp.kd_skpd,
    kd_unit: spp.kd_unit,
    excludeSppId: spp.id,
  });

  const targetSpd = spdList.find((s) => s.no_spd === spp.no_spd) || null;
  const sisaSpd = targetSpd ? targetSpd.sisaSpd : 0;
  const akumulasiSpd = targetSpd ? targetSpd.akumulasiSpd : 0;

  // Daftar SPD s.d. nomor terpilih untuk tabel RINGKASAN SPD
  const targetIndex = targetSpd
    ? spdList.findIndex((s) => s.no_spd === spp.no_spd)
    : -1;
  const ringkasanSpdList =
    targetIndex >= 0 ? spdList.slice(0, targetIndex + 1) : spdList;
  const totalSpdRingkasan = ringkasanSpdList.reduce(
    (acc, curr) => acc + (curr.totalNilai || curr.nilaiSpd || 0),
    0
  );

  // 3. Ringkasan Belanja per jenis SPP yang telah dikeluarkan
  const allSppInOpd = await prisma.trhspp.findMany({
    where: {
      tahunAnggaran: spp.tahunAnggaran,
      kd_skpd: spp.kd_skpd,
      status: { not: "DITOLAK" },
    },
    select: {
      id: true,
      jenis_spp: true,
      nilai: true,
    },
  });

  let belanjaUpGu = 0;
  let belanjaTu = 0;
  let belanjaLs = 0;

  for (const s of allSppInOpd) {
    const v = Number(s.nilai) || 0;
    if (["UP", "GU", "UP_KKPD", "GU_KKPD"].includes(s.jenis_spp)) {
      belanjaUpGu += v;
    } else if (s.jenis_spp === "TU") {
      belanjaTu += v;
    } else {
      belanjaLs += v;
    }
  }

  const totalBelanja = belanjaUpGu + belanjaTu + belanjaLs;

  // Kasubag Keuangan OPD: utamakan kasubagNama, jika kosong cari user dengan Role Kasubag Keuangan (Role 12) di OPD terkait
  let kasubagNama = spp.kasubagNama || null;
  let kasubagNip = spp.kasubagNip || null;
  let kasubagJabatan = spp.kasubagJabatan || null;

  if (!kasubagNama && spp.opdId) {
    try {
      const kasubagUser = await prisma.user.findFirst({
        where: {
          opdId: spp.opdId,
          isActive: true,
          OR: [
            { role: { kode: "12" } },
            { role: { nama: { contains: "kasubag keuangan", mode: "insensitive" } } },
            { role: { nama: { contains: "keuangan", mode: "insensitive" } } },
          ],
        },
        include: { role: true },
        orderBy: { namaLengkap: "asc" },
      });
      if (kasubagUser) {
        kasubagNama = kasubagUser.namaLengkap;
        kasubagNip = kasubagUser.nip || "";
        kasubagJabatan = kasubagUser.jabatan || kasubagUser.role.nama || "Kasubag Keuangan";
      }
    } catch (e) {
      console.error("Gagal cari kasubag default:", e);
    }
  }

  // Jika di OPD tidak ada user Kasubag Keuangan, baru gunakan pptkNama sebagai fallback
  if (!kasubagNama) {
    kasubagNama = spp.pptkNama || null;
    kasubagNip = spp.pptkNip || null;
  }
  if (!kasubagJabatan) {
    kasubagJabatan = "Kasubag Keuangan";
  }

  const spmDoc = spp.spmList && spp.spmList.length > 0 ? spp.spmList[0] : null;
  const isLocked = spp.status === "TELAH DIBUAT SPM" || Boolean(spmDoc);
  const finalStatus = isLocked ? "TELAH DIBUAT SPM" : spp.status;

  const kwRows = await prisma.$queryRawUnsafe<
    Array<{ id: string; kwitansiId: string | null }>
  >(`SELECT id, "kwitansiId" FROM trdspp WHERE "sppId" = $1`, id);
  const kwMap = new Map(kwRows.map((k) => [k.id, k.kwitansiId || null]));

  return {
    ...spp,
    status: finalStatus,
    isLocked,
    spmId: spmDoc?.id || null,
    spmNo: spmDoc?.no_spm || null,
    spmTgl: spmDoc?.tgl_spm ? spmDoc.tgl_spm.toISOString().split("T")[0] : null,
    kasubagNama,
    kasubagNip,
    kasubagJabatan,
    pptkNama: spp.pptkNama || kasubagNama || null,
    pptkNip: spp.pptkNip || kasubagNip || null,
    tgl_spp: spp.tgl_spp.toISOString().split("T")[0],
    tgl_spd: spp.tgl_spd ? spp.tgl_spd.toISOString().split("T")[0] : null,
    nilai: Number(spp.nilai) || 0,
    rincian: spp.rincian.map((d) => ({
      ...d,
      nilai: Number(d.nilai) || 0,
      kwitansiId: kwMap.get(d.id) || null,
    })),
    printInfo: {
      totalDpa,
      sisaDanaBelumSpd: Math.max(0, totalDpa - totalSpdRingkasan),
      targetSpd,
      sisaSpd,
      akumulasiSpd,
      ringkasanSpdList,
      totalSpdRingkasan,
      belanjaUpGu,
      belanjaTu,
      belanjaLs,
      totalBelanja,
      sisaSpdBelumDibelanjakan: totalSpdRingkasan - totalBelanja,
    },
  };
}

export async function saveSpp(data: SaveSppPayload, userNama?: string) {
  const {
    id,
    tahunAnggaran,
    no_spp,
    tgl_spp,
    opdId,
    unitKerjaId,
    jenis_spp,
    bulan,
    keperluan,
    no_spd,
    tgl_spd,
    no_lpj,
    nama_penerima,
    bank_penerima,
    rek_penerima,
    npwp_penerima,
    bendaharaNama,
    bendaharaNip,
    kasubagNama,
    kasubagNip,
    kasubagJabatan,
    pptkNama,
    pptkNip,
    paKpaNama,
    paKpaNip,
    status = "DRAFT",
    keterangan,
    rincian,
  } = data;

  const opd = await prisma.opd.findUnique({
    where: { id: opdId },
    select: { kd_skpd: true, nm_skpd: true },
  });
  if (!opd) {
    throw new Error("Perangkat Daerah (OPD) tidak valid");
  }

  let unitInfo = { kd_unit: null as string | null, nm_unit: null as string | null };
  if (unitKerjaId) {
    const unit = await prisma.unitKerja.findUnique({
      where: { id: unitKerjaId },
      select: { kd_unit: true, nm_unit: true },
    });
    if (unit) {
      unitInfo = { kd_unit: unit.kd_unit, nm_unit: unit.nm_unit };
    }
  }

  // Validasi jika SPP telah diterbitkan SPM maka data dikunci
  let previousNoLpj: string | null = null;
  if (id) {
    const existing = await prisma.trhspp.findUnique({
      where: { id },
      include: {
        spmList: { select: { id: true, no_spm: true } },
      },
    });
    if (
      existing &&
      (existing.status === "TELAH DIBUAT SPM" || existing.spmList.length > 0)
    ) {
      const spmNo = existing.spmList[0]?.no_spm || "";
      throw new Error(
        `Dokumen SPP telah diterbitkan SPM${
          spmNo ? ` (${spmNo})` : ""
        }. Data telah dikunci dan tidak dapat diubah.`
      );
    }
    previousNoLpj = existing?.no_lpj || null;
  }

  // Cek duplikasi nomor SPP pada tahun yang sama
  const existingNo = await prisma.trhspp.findFirst({
    where: {
      tahunAnggaran,
      no_spp,
      ...(id ? { NOT: { id } } : {}),
    },
  });
  if (existingNo) {
    throw new Error(`Nomor SPP "${no_spp}" sudah digunakan pada Tahun Anggaran ${tahunAnggaran}`);
  }

  // Validasi khusus SPP GU / GU_KKPD / GU_NIHIL / TU_NIHIL: wajib memilih LPJ dan LPJ belum pernah dibuatkan SPP
  const isSppGu =
    jenis_spp === "GU" ||
    jenis_spp === "GU_KKPD" ||
    jenis_spp === "GU_NIHIL" ||
    jenis_spp === "TU_NIHIL";
  if (isSppGu) {
    if (!no_lpj || !no_lpj.trim()) {
      throw new Error(
        `Untuk SPP ${jenis_spp.replace(/_/g, " ")}, Nomor LPJ wajib dipilih terlebih dahulu.`
      );
    }
    const existingLpjSpp = await prisma.trhspp.findFirst({
      where: {
        tahunAnggaran,
        no_lpj: no_lpj.trim(),
        status: { notIn: ["DITOLAK", "BATAL"] },
        ...(id ? { NOT: { id } } : {}),
      },
      select: { no_spp: true },
    });
    if (existingLpjSpp) {
      throw new Error(
        `LPJ "${no_lpj.trim()}" sudah pernah dibuatkan SPP (${existingLpjSpp.no_spp}) dan tidak dapat diajukan menjadi SPP lagi.`
      );
    }
  }

  const parsedTglSpp = new Date(tgl_spp);
  const parsedTglSpd = tgl_spd ? new Date(tgl_spd) : null;

  // Hitung total nilai dari rincian
  const totalNilai = rincian.reduce((acc, curr) => acc + (Number(curr.nilai) || 0), 0);

  // Validasi batas sisa SPD jika no_spd diisi:
  // Sisa nilai SPD adalah akumulasi seluruh SPD dari nomor awal sampai nomor terakhir yang dipilih dikurangi nilai seluruh SPP yang keluar
  if (no_spd && no_spd.trim()) {
    const spdTerbitList = await getSpdTerbitList({
      tahunAnggaran,
      kd_skpd: opd.kd_skpd,
      kd_unit: unitInfo.kd_unit,
      excludeSppId: id || undefined,
    });

    const targetSpd = spdTerbitList.find((s) => s.no_spd === no_spd.trim());
    if (targetSpd) {
      const sisaSpd = targetSpd.sisaSpd;
      if (totalNilai > sisaSpd) {
        throw new Error(
          `Nilai SPP (${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR" }).format(
            totalNilai
          )}) melebihi sisa dana SPD ${no_spd.trim()} yang tersedia (${new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
          }).format(
            sisaSpd
          )}). Akumulasi SPD s.d. nomor ini adalah ${new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
          }).format(targetSpd.akumulasiSpd)} dikurangi total seluruh SPP keluar sebesar ${new Intl.NumberFormat(
            "id-ID",
            { style: "currency", currency: "IDR" }
          ).format(targetSpd.totalSppKeluar)}. Pembuatan SPP tidak dapat dilanjutkan.`
        );
      }
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    let header;
    if (id) {
      // Update Header
      header = await tx.trhspp.update({
        where: { id },
        data: {
          tahunAnggaran,
          no_spp,
          tgl_spp: parsedTglSpp,
          kd_skpd: opd.kd_skpd,
          nm_skpd: opd.nm_skpd,
          opdId,
          kd_unit: unitInfo.kd_unit,
          nm_unit: unitInfo.nm_unit,
          unitKerjaId: unitKerjaId || null,
          jenis_spp,
          bulan: bulan || null,
          keperluan,
          nilai: totalNilai,
          no_spd: no_spd || null,
          tgl_spd: parsedTglSpd,
          no_lpj: no_lpj?.trim() || null,
          nama_penerima: nama_penerima || null,
          bank_penerima: bank_penerima || null,
          rek_penerima: rek_penerima || null,
          npwp_penerima: npwp_penerima || null,
          bendaharaNama: bendaharaNama || null,
          bendaharaNip: bendaharaNip || null,
          kasubagNama: kasubagNama || pptkNama || null,
          kasubagNip: kasubagNip || pptkNip || null,
          kasubagJabatan: kasubagJabatan || null,
          pptkNama: pptkNama || kasubagNama || null,
          pptkNip: pptkNip || kasubagNip || null,
          paKpaNama: paKpaNama || null,
          paKpaNip: paKpaNip || null,
          status,
          keterangan: keterangan || null,
        },
      });

      // Ambil kwitansiId sebelumnya sebelum hapus rincian lama
      const prevKwRows = await tx.$queryRawUnsafe<Array<{ kwitansiId: string }>>(
        `SELECT DISTINCT "kwitansiId" FROM trdspp WHERE "sppId" = $1 AND "kwitansiId" IS NOT NULL`,
        id
      );
      const prevKwIds = prevKwRows.map((k) => k.kwitansiId);

      // Hapus rincian lama
      await tx.trdspp.deleteMany({
        where: { sppId: id },
      });

      const newKwIds = (rincian || [])
        .map((r) => r.kwitansiId)
        .filter((kid): kid is string => Boolean(kid && kid.trim()));
      const removedKwIds = prevKwIds.filter((kid) => !newKwIds.includes(kid));
      if (removedKwIds.length > 0) {
        await tx.tblKwitansi.updateMany({
          where: { id: { in: removedKwIds } },
          data: { status: "DRAFT", tgl_persetujuan: null },
        });
      }
    } else {
      // Create Header
      header = await tx.trhspp.create({
        data: {
          tahunAnggaran,
          no_spp,
          tgl_spp: parsedTglSpp,
          kd_skpd: opd.kd_skpd,
          nm_skpd: opd.nm_skpd,
          opdId,
          kd_unit: unitInfo.kd_unit,
          nm_unit: unitInfo.nm_unit,
          unitKerjaId: unitKerjaId || null,
          jenis_spp,
          bulan: bulan || null,
          keperluan,
          nilai: totalNilai,
          no_spd: no_spd || null,
          tgl_spd: parsedTglSpd,
          no_lpj: no_lpj?.trim() || null,
          nama_penerima: nama_penerima || null,
          bank_penerima: bank_penerima || null,
          rek_penerima: rek_penerima || null,
          npwp_penerima: npwp_penerima || null,
          bendaharaNama: bendaharaNama || null,
          bendaharaNip: bendaharaNip || null,
          kasubagNama: kasubagNama || pptkNama || null,
          kasubagNip: kasubagNip || pptkNip || null,
          kasubagJabatan: kasubagJabatan || null,
          pptkNama: pptkNama || kasubagNama || null,
          pptkNip: pptkNip || kasubagNip || null,
          paKpaNama: paKpaNama || null,
          paKpaNip: paKpaNip || null,
          status,
          keterangan: keterangan || null,
        },
      });
    }

    // Insert rincian trdspp
    if (rincian && rincian.length > 0) {
      const isUp = jenis_spp === "UP" || jenis_spp === "UP_KKPD" || jenis_spp === "TU";
      await tx.trdspp.createMany({
        data: rincian.map((r) => ({
          sppId: header.id,
          tahunAnggaran,
          kd_skpd: opd.kd_skpd,
          kd_unit: unitInfo.kd_unit,
          kd_program: isUp ? "" : (r.kd_program || ""),
          nm_program: isUp ? "" : (r.nm_program || ""),
          kd_kegiatan: isUp ? "" : (r.kd_kegiatan || ""),
          nm_kegiatan: isUp ? "" : (r.nm_kegiatan || ""),
          kd_sub_kegiatan: isUp ? "" : (r.kd_sub_kegiatan || ""),
          nm_sub_kegiatan: isUp ? "" : (r.nm_sub_kegiatan || ""),
          kd_rek6: r.kd_rek6,
          nm_rek6: r.nm_rek6,
          nilai: Number(r.nilai) || 0,
          sumberDana: r.sumberDana || null,
        })),
      });

      for (const r of rincian) {
        if (r.kwitansiId) {
          await tx.$executeRawUnsafe(
            `UPDATE trdspp SET "kwitansiId" = $1 WHERE "sppId" = $2 AND kd_sub_kegiatan = $3 AND kd_rek6 = $4`,
            r.kwitansiId,
            header.id,
            r.kd_sub_kegiatan || "",
            r.kd_rek6
          );
        }
      }

      if (jenis_spp === "LS_BARANG_JASA") {
        const selectedKwIds = Array.from(
          new Set(
            rincian
              .map((r) => r.kwitansiId)
              .filter((kid): kid is string => Boolean(kid && kid.trim()))
          )
        );
        if (selectedKwIds.length > 0) {
          await tx.$executeRawUnsafe(
            `UPDATE tbl_kwitansi
             SET status = 'DISETUJUI',
                 tgl_persetujuan = COALESCE(tgl_persetujuan, NOW()),
                 "updatedAt" = NOW()
             WHERE id = ANY($1::text[])`,
            selectedKwIds
          );
        }
      }
    }

    // Update status LPJ menjadi DIAJUKAN ketika sudah dibuat SPP
    if (previousNoLpj && previousNoLpj !== no_lpj?.trim()) {
      await tx.trlpj.updateMany({
        where: { tahunAnggaran, no_lpj: previousNoLpj },
        data: { status: "DRAFT" },
      });
      await tx.trlpjKkpd.updateMany({
        where: { tahunAnggaran, no_lpj: previousNoLpj },
        data: { status: "DRAFT" },
      });
    }
    if (isSppGu && no_lpj && no_lpj.trim()) {
      await tx.trlpj.updateMany({
        where: { tahunAnggaran, no_lpj: no_lpj.trim() },
        data: { status: "DIAJUKAN" },
      });
      await tx.trlpjKkpd.updateMany({
        where: { tahunAnggaran, no_lpj: no_lpj.trim() },
        data: { status: "DIAJUKAN" },
      });
    }

    return header;
  });

  return result;
}

export async function deleteSpp(id: string) {
  const spp = await prisma.trhspp.findUnique({
    where: { id },
    include: {
      spmList: { select: { id: true, no_spm: true } },
    },
  });
  if (!spp) {
    throw new Error("Dokumen SPP tidak ditemukan");
  }
  if (
    spp.status === "TELAH DIBUAT SPM" ||
    spp.status === "DIVERIFIKASI" ||
    spp.spmList.length > 0
  ) {
    const spmNo = spp.spmList[0]?.no_spm || "";
    throw new Error(
      `Dokumen SPP tidak dapat dihapus karena telah diterbitkan SPM${
        spmNo ? ` (${spmNo})` : ""
      }. Data telah dikunci.`
    );
  }

  await prisma.$transaction(async (tx) => {
    const kwRows = await tx.$queryRawUnsafe<Array<{ kwitansiId: string }>>(
      `SELECT DISTINCT "kwitansiId" FROM trdspp WHERE "sppId" = $1 AND "kwitansiId" IS NOT NULL`,
      id
    );
    const kwIds = kwRows.map((k) => k.kwitansiId);

    await tx.trhspp.delete({
      where: { id },
    });

    if (kwIds.length > 0) {
      await tx.tblKwitansi.updateMany({
        where: { id: { in: kwIds } },
        data: { status: "DRAFT", tgl_persetujuan: null },
      });
    }

    if (spp.no_lpj) {
      await tx.trlpj.updateMany({
        where: {
          tahunAnggaran: spp.tahunAnggaran,
          no_lpj: spp.no_lpj,
        },
        data: { status: "DRAFT" },
      });
      await tx.trlpjKkpd.updateMany({
        where: {
          tahunAnggaran: spp.tahunAnggaran,
          no_lpj: spp.no_lpj,
        },
        data: { status: "DRAFT" },
      });
    }
  });

  return { success: true };
}

/**
 * Mengambil daftar Rekening Belanja DPA (trdrka) dan dikontrol terhadap akumulasi batas SPD terbit (tr_spd)
 * serta akumulasi SPP sebelumnya
 */
export async function getRekeningReferensiForSpp(params: {
  tahunAnggaran: number;
  kd_skpd: string;
  kd_unit?: string | null;
  excludeSppId?: string | null;
}) {
  const { tahunAnggaran, kd_skpd, kd_unit, excludeSppId } = params;

  // 1. Ambil seluruh rekening belanja akun 5 dari trdrka
  const drkaRows = await prisma.trdrka.findMany({
    where: {
      tahunAnggaran,
      kd_skpd,
      kd_rek6: { startsWith: "5" },
    },
    orderBy: [
      { kd_sub_kegiatan: "asc" },
      { kd_rek6: "asc" },
    ],
  });

  // 2. Ambil total batas SPD yang sudah diterbitkan pada tr_spd
  const spdRows = await prisma.spd.findMany({
    where: {
      tahunAnggaran,
      kd_skpd,
    },
  });

  const spdMap = new Map<string, number>();
  spdRows.forEach((s) => {
    const key = `${s.kd_sub_kegiatan}_${s.kd_rek6}`;
    const cur = spdMap.get(key) || 0;
    spdMap.set(key, cur + (Number(s.nilai) || 0));
  });

  // 3. Ambil akumulasi SPP yang sudah diterbitkan sebelumnya pada trdspp
  const sppLaluRows = await prisma.trdspp.findMany({
    where: {
      tahunAnggaran,
      kd_skpd,
      ...(excludeSppId ? { sppId: { not: excludeSppId } } : {}),
      spp: {
        status: { in: ["DRAFT", "DIAJUKAN", "DIVERIFIKASI"] },
      },
    },
    select: {
      kd_sub_kegiatan: true,
      kd_rek6: true,
      nilai: true,
    },
  });

  const sppLaluMap = new Map<string, number>();
  sppLaluRows.forEach((r) => {
    const key = `${r.kd_sub_kegiatan}_${r.kd_rek6}`;
    const cur = sppLaluMap.get(key) || 0;
    sppLaluMap.set(key, cur + (Number(r.nilai) || 0));
  });

  // Susun data per rekening
  const rekeningList = drkaRows.map((r) => {
    const pagu =
      r.nilai_ubah !== null && r.nilai_ubah !== undefined
        ? Number(r.nilai_ubah)
        : Number(r.nilai) || 0;

    const key = `${r.kd_sub_kegiatan}_${r.kd_rek6}`;
    const totalSpd = spdMap.get(key) || 0;
    const totalSppLalu = sppLaluMap.get(key) || 0;
    const sisaSpd = Math.max(0, totalSpd - totalSppLalu);

    return {
      kd_program: r.kd_program,
      nm_program: r.nm_program,
      kd_kegiatan: r.kd_kegiatan,
      nm_kegiatan: r.nm_kegiatan,
      kd_sub_kegiatan: r.kd_sub_kegiatan,
      nm_sub_kegiatan: r.nm_sub_kegiatan,
      kd_rek6: r.kd_rek6,
      nm_rek6: r.nm_rek6,
      paguDpa: pagu,
      totalSpd,
      totalSppLalu,
      sisaSpd,
    };
  });

  return rekeningList;
}

/**
 * Mengambil daftar Kuitansi SPJ berstatus DIAJUKAN dengan jenis pembayaran LS
 * beserta kontrol sisa SPD untuk SPP-LS Barang & Jasa
 */
export async function getKwitansiLsForSpp(params: {
  tahunAnggaran: number;
  kd_skpd: string;
  kd_unit?: string;
  excludeSppId?: string;
}) {
  const { tahunAnggaran, kd_skpd, kd_unit, excludeSppId } = params;

  const [kwitansiList, spdRows, sppLaluRows] = await Promise.all([
    prisma.tblKwitansi.findMany({
      where: {
        tahunAnggaran,
        kd_skpd,
        ...(kd_unit ? { kd_unit } : {}),
        status: "DIAJUKAN",
        jns_beban: "LS",
      },
      include: {
        penerimaList: {
          take: 1,
          select: { nm_penerima: true },
        },
      },
      orderBy: [{ tanggal: "desc" }, { nomor: "desc" }],
    }),
    prisma.spd.findMany({
      where: {
        tahunAnggaran,
        kd_skpd,
        status: "AKTIF",
      },
      select: {
        kd_sub_kegiatan: true,
        kd_rek6: true,
        nilai: true,
      },
    }),
    prisma.trdspp.findMany({
      where: {
        tahunAnggaran,
        kd_skpd,
        ...(excludeSppId ? { sppId: { not: excludeSppId } } : {}),
        spp: {
          status: { in: ["DRAFT", "DIAJUKAN", "DIVERIFIKASI"] },
        },
      },
      select: {
        kd_sub_kegiatan: true,
        kd_rek6: true,
        nilai: true,
      },
    }),
  ]);

  const spdMap = new Map<string, number>();
  spdRows.forEach((s) => {
    const key = `${s.kd_sub_kegiatan}_${s.kd_rek6}`;
    spdMap.set(key, (spdMap.get(key) || 0) + (Number(s.nilai) || 0));
  });

  const sppLaluMap = new Map<string, number>();
  sppLaluRows.forEach((r) => {
    const key = `${r.kd_sub_kegiatan}_${r.kd_rek6}`;
    sppLaluMap.set(key, (sppLaluMap.get(key) || 0) + (Number(r.nilai) || 0));
  });

  return kwitansiList.map((k) => {
    const key = `${k.kd_sub_kegiatan}_${k.kd_rek6}`;
    const totalSpd = spdMap.get(key) || 0;
    const totalSppLalu = sppLaluMap.get(key) || 0;
    const sisaSpd = Math.max(0, totalSpd - totalSppLalu);

    return {
      kwitansiId: k.id,
      nomor: k.nomor,
      tanggal: k.tanggal.toISOString().slice(0, 10),
      uraian: k.uraian,
      kd_program: k.kd_program || "",
      nm_program: k.nm_program || "",
      kd_kegiatan: k.kd_kegiatan || "",
      nm_kegiatan: k.nm_kegiatan || "",
      kd_sub_kegiatan: k.kd_sub_kegiatan,
      nm_sub_kegiatan: k.nm_sub_kegiatan,
      kd_rek6: k.kd_rek6,
      nm_rek6: k.nm_rek6,
      nilai: Number(k.nilai) || 0,
      nilai_bersih: Number(k.nilai_bersih) || 0,
      penerimaNama: k.penerimaList?.[0]?.nm_penerima || null,
      totalSpd,
      totalSppLalu,
      sisaSpd,
    };
  });
}

/**
 * Mengambil data penetapan UP dari tabel tr_penetapan_up untuk SPP-UP
 * beserta rekening default 1.1.01.03.01.0001 - Kas di Bendahara Pengeluaran
 */
export async function getPenetapanUpForSpp(params: {
  tahunAnggaran: number;
  opdId: string;
}) {
  const { tahunAnggaran, opdId } = params;

  const penetapan = await prisma.penetapanUp.findUnique({
    where: {
      tahunAnggaran_opdId: {
        tahunAnggaran,
        opdId,
      },
    },
    include: {
      opd: {
        select: {
          kd_skpd: true,
          nm_skpd: true,
          kepalaNama: true,
          kepalaNip: true,
        },
      },
    },
  });

  const nominalUp = penetapan ? Number(penetapan.nominalUp) || 0 : 0;
  const nominalKkpd = penetapan ? Number(penetapan.nominalKkpd) || 0 : 0;

  return {
    penetapanId: penetapan?.id || null,
    tahunAnggaran,
    opdId,
    no_sk: penetapan?.no_sk || null,
    tgl_sk: penetapan?.tgl_sk
      ? penetapan.tgl_sk.toISOString().split("T")[0]
      : null,
    nominalUp,
    nominalKkpd,
    status: penetapan?.status || "BELUM_DITETAPKAN",
    rekeningKas: {
      kd_rek6: "1.1.01.03.01.0001",
      nm_rek6: "Kas di Bendahara Pengeluaran",
      kd_program: "",
      nm_program: "",
      kd_kegiatan: "",
      nm_kegiatan: "",
      kd_sub_kegiatan: "",
      nm_sub_kegiatan: "",
      nilai: nominalUp,
    },
  };
}

/**
 * Mengambil daftar SPD unik yang telah terbit (tr_spd) untuk dipilih dalam modal SPP.
 * Aturan perhitungan sisa SPD:
 * Akumulasi seluruh SPD dari nomor awal sampai nomor terakhir yang dipilih dikurangi nilai seluruh SPP yang keluar.
 */
export async function getSpdTerbitList(params: {
  tahunAnggaran: number;
  kd_skpd: string;
  kd_unit?: string | null;
  excludeSppId?: string | null;
}) {
  const { tahunAnggaran, kd_skpd, kd_unit, excludeSppId } = params;

  // 1. Ambil seluruh baris SPD aktif terurut dari awal secara kronologis (triwulan & tanggal terawal)
  const spdRows = await prisma.spd.findMany({
    where: {
      tahunAnggaran,
      kd_skpd,
      status: "AKTIF",
      ...(kd_unit ? { kd_unit } : {}),
    },
    orderBy: [
      { triwulan: "asc" },
      { tgl_spd: "asc" },
      { no_spd: "asc" },
    ],
  });

  // 2. Ambil total akumulasi seluruh SPP yang telah keluar untuk SKPD ini (yang tidak ditolak)
  const sppAgg = await prisma.trhspp.aggregate({
    where: {
      tahunAnggaran,
      kd_skpd,
      status: { not: "DITOLAK" },
      ...(excludeSppId ? { id: { not: excludeSppId } } : {}),
    },
    _sum: {
      nilai: true,
    },
  });
  const totalSppKeluar = Number(sppAgg._sum.nilai) || 0;

  // 3. Kelompokkan per no_spd secara terurut dari nomor awal ke nomor berikutnya
  const spdOrderedList: {
    no_spd: string;
    tgl_spd: string;
    triwulan: number;
    periode: string;
    totalNilai: number;     // Nilai lembar SPD ini
    nilaiSpd: number;       // Alias nilai lembar SPD
    akumulasiSpd: number;   // Akumulasi SPD dari nomor awal s.d. nomor ini
    totalSppKeluar: number; // Nilai seluruh SPP yang keluar
    sisaSpd: number;        // Sisa nilai SPD = akumulasiSpd - totalSppKeluar
    usedNilai: number;      // Kompatibilitas alias untuk totalSppKeluar
    sisaNilai: number;      // Kompatibilitas alias untuk sisaSpd
    keterangan: string | null;
    kd_skpd: string;
    nm_skpd: string;
    kd_unit: string | null;
    nm_unit: string | null;
    countRekening: number;
  }[] = [];

  const spdMap = new Map<string, (typeof spdOrderedList)[0]>();

  for (const s of spdRows) {
    const key = s.no_spd;
    const val = Number(s.nilai) || 0;
    const existing = spdMap.get(key);
    if (existing) {
      existing.totalNilai += val;
      existing.nilaiSpd += val;
      existing.countRekening += 1;
    } else {
      const item = {
        no_spd: s.no_spd,
        tgl_spd: s.tgl_spd ? s.tgl_spd.toISOString().split("T")[0] : "",
        triwulan: s.triwulan,
        periode: s.periode,
        totalNilai: val,
        nilaiSpd: val,
        akumulasiSpd: 0,
        totalSppKeluar: totalSppKeluar,
        sisaSpd: 0,
        usedNilai: totalSppKeluar,
        sisaNilai: 0,
        keterangan: s.keterangan || null,
        kd_skpd: s.kd_skpd,
        nm_skpd: s.nm_skpd,
        kd_unit: s.kd_unit,
        nm_unit: s.nm_unit,
        countRekening: 1,
      };
      spdMap.set(key, item);
      spdOrderedList.push(item);
    }
  }

  // 4. Hitung akumulasi SPD dari nomor awal sampai nomor berjalan,
  // dan hitung sisa nilai SPD = akumulasiSpd - totalSppKeluar
  let runningAkumulasi = 0;
  for (const item of spdOrderedList) {
    runningAkumulasi += item.nilaiSpd;
    item.akumulasiSpd = runningAkumulasi;
    item.totalSppKeluar = totalSppKeluar;
    item.usedNilai = totalSppKeluar;
    item.sisaSpd = Math.max(0, runningAkumulasi - totalSppKeluar);
    item.sisaNilai = item.sisaSpd;
  }

  return spdOrderedList;
}

/**
 * Menghitung nomor urut SPP berikutnya berdasarkan format:
 * 900/no_urut/kd_unit/SPP/jns_spp/tahun
 */
export async function getNextSppSequence(params: {
  tahunAnggaran: number;
  kd_skpd: string;
}) {
  const rows = await prisma.trhspp.findMany({
    where: {
      tahunAnggaran: params.tahunAnggaran,
      kd_skpd: params.kd_skpd,
    },
    select: { no_spp: true },
  });

  let maxSeq = 0;
  for (const r of rows) {
    // Format: 900/00003/...
    const parts = r.no_spp.split("/");
    if (parts.length >= 2 && parts[0] === "900") {
      const num = parseInt(parts[1], 10);
      if (!isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  return maxSeq + 1;
}

export async function getAvailableLpjForSpp(params: {
  tahunAnggaran: number;
  opdId: string;
  kd_unit?: string;
  jenis_spp: string;
  include_no_lpj?: string;
}) {
  const targetJenisList =
    params.jenis_spp === "GU_KKPD"
      ? ["KKPD", "UP_KKPD", "GU_KKPD"]
      : params.jenis_spp === "TU_NIHIL"
        ? ["TU"]
        : ["UP", "GU"];

  // Ambil no_lpj yang sudah pernah dibuatkan SPP aktif
  const usedSpps = await prisma.trhspp.findMany({
    where: {
      tahunAnggaran: params.tahunAnggaran,
      no_lpj: { not: null },
      status: { notIn: ["DITOLAK", "BATAL"] },
    },
    select: { no_lpj: true },
  });
  const usedSet = new Set(
    usedSpps
      .map((s) => s.no_lpj)
      .filter((n): n is string => Boolean(n) && n !== params.include_no_lpj)
  );

  const whereLpj: any = {
    tahunAnggaran: params.tahunAnggaran,
    opdId: params.opdId,
    jenis_lpj: { in: targetJenisList },
  };
  if (params.kd_unit && params.kd_unit !== "ALL") {
    whereLpj.OR = [
      { kd_unit: params.kd_unit },
      { kd_unit: null },
      { kd_unit: "" },
    ];
  }

  const lpjRows =
    params.jenis_spp === "GU_KKPD"
      ? await prisma.trlpjKkpd.findMany({
          where: whereLpj,
          orderBy: [{ tgl_lpj: "desc" }, { no_lpj: "desc" }],
        })
      : await prisma.trlpj.findMany({
          where: whereLpj,
          orderBy: [{ tgl_lpj: "desc" }, { no_lpj: "desc" }],
        });

  // Ambil referensi program & kegiatan dari trdrka untuk opd terkait
  const opd = await prisma.opd.findUnique({
    where: { id: params.opdId },
    select: { kd_skpd: true },
  });
  const rkaRefs = opd
    ? await prisma.trdrka.findMany({
        where: { tahunAnggaran: params.tahunAnggaran, kd_skpd: opd.kd_skpd },
        select: {
          kd_program: true,
          nm_program: true,
          kd_kegiatan: true,
          nm_kegiatan: true,
          kd_sub_kegiatan: true,
          nm_sub_kegiatan: true,
        },
      })
    : [];
  const subMetaMap = new Map<
    string,
    {
      kd_program: string;
      nm_program: string;
      kd_kegiatan: string;
      nm_kegiatan: string;
      nm_sub_kegiatan: string;
    }
  >();
  for (const r of rkaRefs) {
    if (!subMetaMap.has(r.kd_sub_kegiatan)) {
      subMetaMap.set(r.kd_sub_kegiatan, {
        kd_program: r.kd_program,
        nm_program: r.nm_program,
        kd_kegiatan: r.kd_kegiatan,
        nm_kegiatan: r.nm_kegiatan,
        nm_sub_kegiatan: r.nm_sub_kegiatan,
      });
    }
  }

  const grouped = new Map<
    string,
    {
      no_lpj: string;
      tgl_lpj: Date;
      tgl_awal: Date;
      tgl_akhir: Date;
      jenis_lpj: string;
      no_sp2d: string | null;
      keterangan: string;
      total_nilai: number;
      summaryMap: Map<
        string,
        {
          kd_program: string;
          nm_program: string;
          kd_kegiatan: string;
          nm_kegiatan: string;
          kd_sub_kegiatan: string;
          nm_sub_kegiatan: string;
          kd_rek6: string;
          nm_rek6: string;
          nilai: number;
        }
      >;
    }
  >();

  for (const r of lpjRows) {
    if (usedSet.has(r.no_lpj)) continue;
    let g = grouped.get(r.no_lpj);
    if (!g) {
      g = {
        no_lpj: r.no_lpj,
        tgl_lpj: r.tgl_lpj,
        tgl_awal: r.tgl_awal,
        tgl_akhir: r.tgl_akhir,
        jenis_lpj: r.jenis_lpj,
        no_sp2d: r.no_sp2d || null,
        keterangan: r.keterangan,
        total_nilai: 0,
        summaryMap: new Map(),
      };
      grouped.set(r.no_lpj, g);
    }

    const val = Number(r.nilai) || 0;
    g.total_nilai += val;

    const sumKey = `${r.kd_sub_kegiatan}__${r.kd_rek6}`;
    const existingItem = g.summaryMap.get(sumKey);
    if (existingItem) {
      existingItem.nilai += val;
    } else {
      const meta = subMetaMap.get(r.kd_sub_kegiatan);
      const parts = String(r.kd_sub_kegiatan || "").split(".");
      g.summaryMap.set(sumKey, {
        kd_program:
          meta?.kd_program ||
          (parts.length >= 3 ? parts.slice(0, 3).join(".") : "-"),
        nm_program: meta?.nm_program || "-",
        kd_kegiatan:
          meta?.kd_kegiatan ||
          (parts.length >= 5 ? parts.slice(0, 5).join(".") : "-"),
        nm_kegiatan: meta?.nm_kegiatan || "-",
        kd_sub_kegiatan: r.kd_sub_kegiatan,
        nm_sub_kegiatan: meta?.nm_sub_kegiatan || r.nm_sub_kegiatan,
        kd_rek6: r.kd_rek6,
        nm_rek6: r.nm_rek6,
        nilai: val,
      });
    }
  }

  return Array.from(grouped.values()).map((g) => ({
    no_lpj: g.no_lpj,
    tgl_lpj: g.tgl_lpj,
    tgl_awal: g.tgl_awal,
    tgl_akhir: g.tgl_akhir,
    jenis_lpj: g.jenis_lpj,
    no_sp2d: g.no_sp2d,
    keterangan: g.keterangan,
    total_nilai: g.total_nilai,
    rincian: Array.from(g.summaryMap.values()).sort((a, b) =>
      `${a.kd_sub_kegiatan}.${a.kd_rek6}`.localeCompare(
        `${b.kd_sub_kegiatan}.${b.kd_rek6}`
      )
    ),
  }));
}

/**
 * Mengambil data Petugas Penandatangan berdasarkan role dan OPD terkait
 * - Bendahara Pengeluaran (Role Kode: 10 / nama mengandung Bendahara)
 * - PPTK (Role Kode: 9 / nama mengandung PPTK)
 * - PA / KPA (Role Kode: 7 / kepala OPD)
 */
export async function getPetugasPenandatanganByOpd(opdId: string) {
  const users = await prisma.user.findMany({
    where: {
      opdId,
      isActive: true,
    },
    include: {
      role: {
        select: {
          id: true,
          kode: true,
          nama: true,
        },
      },
    },
    orderBy: { namaLengkap: "asc" },
  });

  const opd = await prisma.opd.findUnique({
    where: { id: opdId },
    select: {
      kepalaNama: true,
      kepalaNip: true,
      kepalaJabatan: true,
    },
  });

  // Bendahara Pengeluaran: role kode 10 atau nama role mengandung bendahara
  const bendaharaList = users
    .filter(
      (u) =>
        u.role.kode === "10" ||
        u.role.nama.toLowerCase().includes("bendahara")
    )
    .map((u) => ({
      id: u.id,
      nama: u.namaLengkap,
      nip: u.nip || "",
      jabatan: u.jabatan || u.role.nama,
    }));

  // Kasubag Keuangan: role kode 12 atau nama role mengandung kasubag keuangan / keuangan
  const kasubagList = users
    .filter(
      (u) =>
        u.role.kode === "12" ||
        u.role.nama.toLowerCase().includes("kasubag keuangan") ||
        (u.role.nama.toLowerCase().includes("keuangan") &&
          !u.role.nama.toLowerCase().includes("bendahara"))
    )
    .map((u) => ({
      id: u.id,
      nama: u.namaLengkap,
      nip: u.nip || "",
      jabatan: u.jabatan || u.role.nama || "Kasubag Keuangan",
    }));

  // PPTK: role kode 9 atau nama role mengandung pptk
  const pptkList = users
    .filter(
      (u) =>
        u.role.kode === "9" ||
        u.role.nama.toLowerCase().includes("pptk")
    )
    .map((u) => ({
      id: u.id,
      nama: u.namaLengkap,
      nip: u.nip || "",
      jabatan: u.jabatan || u.role.nama,
    }));

  // PA / KPA: role kode 7 atau nama role mengandung PA / KPA
  const paKpaList = users
    .filter(
      (u) =>
        u.role.kode === "7" ||
        u.role.nama.toLowerCase().includes("pa") ||
        u.role.nama.toLowerCase().includes("kpa")
    )
    .map((u) => ({
      id: u.id,
      nama: u.namaLengkap,
      nip: u.nip || "",
      jabatan: u.jabatan || u.role.nama,
    }));

  // Tambahkan kepala OPD ke opsi PA jika belum terdaftar
  if (opd?.kepalaNama) {
    const exists = paKpaList.some(
      (p) => p.nama.toLowerCase() === opd.kepalaNama?.toLowerCase()
    );
    if (!exists) {
      paKpaList.unshift({
        id: "kepala-opd",
        nama: opd.kepalaNama,
        nip: opd.kepalaNip || "",
        jabatan: opd.kepalaJabatan || "Pengguna Anggaran (Kepala SKPD)",
      });
    }
  }

  return {
    bendaharaList,
    kasubagList,
    pptkList,
    paKpaList,
  };
}

/**
 * Mengambil data Register SPP lintas jenis dengan filter
 */
export async function getRegisterSppData(params: {
  tahunAnggaran: number;
  opdId?: string | null;
  jenisSpp?: string | null;
  tglMulai?: string | null;
  tglSelesai?: string | null;
  status?: string | null;
  search?: string | null;
}) {
  const { tahunAnggaran, opdId, jenisSpp, tglMulai, tglSelesai, status, search } =
    params;

  const where: any = {
    tahunAnggaran,
  };

  if (opdId && opdId !== "ALL") {
    where.opdId = opdId;
  }

  if (jenisSpp && jenisSpp !== "ALL") {
    const variants = [
      jenisSpp,
      jenisSpp.replace(/_/g, "-"),
      jenisSpp.replace(/-/g, "_"),
    ];
    where.jenis_spp = { in: Array.from(new Set(variants)) };
  }

  if (status && status !== "ALL") {
    if (status === "TELAH DIBUAT SPM") {
      where.OR = [
        { status: "TELAH DIBUAT SPM" },
        { spmList: { some: {} } },
      ];
    } else if (status === "DIAJUKAN") {
      where.status = "DIAJUKAN";
      where.spmList = { none: {} };
    } else {
      where.status = status;
    }
  }

  if (tglMulai && tglSelesai) {
    where.tgl_spp = {
      gte: new Date(tglMulai),
      lte: new Date(tglSelesai),
    };
  }

  if (search && search.trim()) {
    const q = search.trim();
    where.OR = [
      { no_spp: { contains: q, mode: "insensitive" } },
      { keperluan: { contains: q, mode: "insensitive" } },
      { nm_skpd: { contains: q, mode: "insensitive" } },
      { no_spd: { contains: q, mode: "insensitive" } },
    ];
  }

  const rows = await prisma.trhspp.findMany({
    where,
    orderBy: [{ tgl_spp: "asc" }, { no_spp: "asc" }],
    include: {
      _count: {
        select: { rincian: true },
      },
    },
  });

  let totalNilai = 0;
  const items = rows.map((r, idx) => {
    const val = Number(r.nilai) || 0;
    totalNilai += val;
    return {
      noUrut: idx + 1,
      id: r.id,
      no_spp: r.no_spp,
      tgl_spp: r.tgl_spp.toISOString().split("T")[0],
      kd_skpd: r.kd_skpd,
      nm_skpd: r.nm_skpd,
      jenis_spp: r.jenis_spp,
      keperluan: r.keperluan,
      nilai: val,
      no_spd: r.no_spd || "-",
      nama_penerima: r.nama_penerima || "-",
      bendaharaNama: r.bendaharaNama || "-",
      status: r.status,
    };
  });

  return {
    tahunAnggaran,
    totalItems: items.length,
    totalNilai,
    items,
  };
}

