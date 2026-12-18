import { prisma } from "@/lib/prisma";
import type { SessionPayload } from "@/lib/session";
import {
  getRestrictedSkpd,
  isAkuntansiAuthorized,
  ListSumberParams,
  resolveUnitInfo,
  sanitizeIds,
  SumberJurnalItem,
} from "./posting-jurnal.shared";

function getKasAccountByJenisSpb(jenis: string): {
  kd_rek6: string;
  nm_rek6: string;
} {
  const norm = (jenis || "").toUpperCase().trim();
  if (norm === "BOK") {
    return {
      kd_rek6: "1.1.01.06.01.0002",
      nm_rek6: "Kas Dana Kapitasi pada FKTP - BOK",
    };
  }
  if (norm === "BOS") {
    return {
      kd_rek6: "1.1.01.05.01.0001",
      nm_rek6: "Kas Dana BOS",
    };
  }
  return {
    kd_rek6: "1.1.01.06.01.0001",
    nm_rek6: "Kas Dana Kapitasi pada FKTP",
  };
}

export async function listSumberJurnalSpb(
  params: ListSumberParams
): Promise<SumberJurnalItem[]> {
  const { tahunAnggaran, kd_skpd, kd_unit, startDate, endDate } = params;
  const where: any = { tahunAnggaran, kd_skpd };
  if (kd_unit) where.kd_unit = kd_unit;
  if (startDate || endDate) {
    where.tgl_sp2b = {};
    if (startDate) where.tgl_sp2b.gte = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) where.tgl_sp2b.lte = new Date(`${endDate}T23:59:59.999Z`);
  }

  const rows = await prisma.trhsp2b.findMany({
    where,
    orderBy: [{ tgl_sp2b: "desc" }, { no_sp2b: "desc" }],
  });

  const noVouchers = rows.map((r) => `${r.no_sp2b.trim()}/14`);
  const postedHeaders =
    noVouchers.length > 0
      ? await prisma.trhmaping.findMany({
          where: { no_voucher: { in: noVouchers } },
          select: { no_voucher: true },
        })
      : [];
  const postedSet = new Set(postedHeaders.map((h) => h.no_voucher));

  return rows.map((r) => ({
    id: r.id,
    nomor: r.no_sp2b,
    tanggal: r.tgl_sp2b.toISOString().split("T")[0],
    kd_skpd: r.kd_skpd,
    nm_skpd: r.nm_skpd,
    kd_unit: r.kd_unit || null,
    nm_unit: r.nm_unit || null,
    uraian:
      r.keterangan ||
      `SPB ${r.jenis} Tahap ${r.tahap} (SP3B: ${r.no_sp3b})`,
    rekening: `SP3B: ${r.no_sp3b}`,
    jenisLabel: `SPB ${r.jenis} T.${r.tahap}`,
    nilai: (Number(r.pendapatan) || 0) + (Number(r.belanja) || 0),
    pendapatan: Number(r.pendapatan) || 0,
    belanja: Number(r.belanja) || 0,
    statusSumber: r.verif === "1" ? "TERVERIFIKASI" : "BELUM VERIF",
    statusPosting: postedSet.has(`${r.no_sp2b.trim()}/14`) ? "SUDAH" : "BELUM",
  }));
}

export async function postJurnalSpb(
  session: SessionPayload,
  ids: string[]
) {
  if (!isAkuntansiAuthorized(session, "spb")) {
    throw new Error("Akses ditolak untuk Posting Jurnal SPB.");
  }

  const cleanIds = sanitizeIds(ids);
  if (cleanIds.length === 0) {
    throw new Error("Pilih minimal satu data SPB untuk diposting.");
  }

  const restrictedSkpd = await getRestrictedSkpd(session);

  return prisma.$transaction(async (tx) => {
    const where: any = { id: { in: cleanIds } };
    if (restrictedSkpd) where.kd_skpd = restrictedSkpd;

    const rows = await tx.trhsp2b.findMany({
      where,
      include: {
        sp3b: {
          include: {
            rincianPendapatan: { orderBy: { kd_rek6: "asc" } },
            rincianBelanja: {
              orderBy: [{ kd_sub_kegiatan: "asc" }, { kd_rek6: "asc" }],
            },
          },
        },
      },
      orderBy: [{ tgl_sp2b: "asc" }, { no_sp2b: "asc" }],
    });

    if (rows.length === 0) {
      throw new Error("Data SPB tidak ditemukan.");
    }

    const noVouchers = rows.map((r) => `${r.no_sp2b.trim()}/14`);
    const existingVouchers = await tx.trhmaping.findMany({
      where: { no_voucher: { in: noVouchers } },
      select: { no_voucher: true },
    });
    const postedSet = new Set(existingVouchers.map((v) => v.no_voucher));

    const unpostedRows = rows.filter(
      (r) => !postedSet.has(`${r.no_sp2b.trim()}/14`)
    );
    if (unpostedRows.length === 0) {
      throw new Error("Semua data SPB yang dipilih sudah diposting ke jurnal.");
    }

    let postedCount = 0;

    for (const row of unpostedRows) {
      const noVoucher = `${row.no_sp2b.trim()}/14`;
      const tglVoucher = row.tgl_sp2b;
      const keterangan =
        row.keterangan ||
        `Pengesahan Pendapatan & Belanja SPB ${row.jenis} (${row.no_sp2b})`;
      const unitInfo = await resolveUnitInfo(tx, row);
      const kasAccount = getKasAccountByJenisSpb(row.jenis);

      const pendDetails = (row.sp3b?.rincianPendapatan || []).filter(
        (p) => Number(p.nilai) > 0
      );
      const belDetails = (row.sp3b?.rincianBelanja || []).filter(
        (b) => Number(b.nilai) > 0
      );

      if (pendDetails.length === 0 && belDetails.length === 0) {
        throw new Error(
          `SPB "${row.no_sp2b}" tidak memiliki rincian pendapatan maupun belanja pada SP3B asal.`
        );
      }

      const allSourceCodes = Array.from(
        new Set([
          ...pendDetails.map((p) => p.kd_rek6.slice(0, 17).trim()),
          ...belDetails.map((b) => b.kd_rek6.slice(0, 17).trim()),
        ])
      );

      const sourceReks =
        allSourceCodes.length > 0
          ? await tx.msRek6.findMany({
              where: { kd_rek6: { in: allSourceCodes } },
              select: {
                kd_rek6: true,
                nm_rek6: true,
                map_lo: true,
                map_utang: true,
              },
            })
          : [];
      const sourceRekMap = new Map(
        sourceReks.map((r) => [r.kd_rek6.trim(), r])
      );

      const targetCodes = Array.from(
        new Set(
          sourceReks
            .flatMap((r) => [r.map_lo, r.map_utang])
            .filter((x): x is string => Boolean(x && x.trim()))
            .map((x) => x.trim())
        )
      );
      const targetReks =
        targetCodes.length > 0
          ? await tx.msRek6.findMany({
              where: { kd_rek6: { in: targetCodes } },
              select: { kd_rek6: true, nm_rek6: true },
            })
          : [];
      const targetRekMap = new Map(targetReks.map((r) => [r.kd_rek6, r]));

      const detailLines: any[] = [];

      // 1. JURNAL PENDAPATAN (mengikuti pola posting penerimaan)
      for (const p of pendDetails) {
        const nilai = Number(p.nilai) || 0;
        const kdSub = p.kd_sub_kegiatan || "";
        const nmSub = p.nm_sub_kegiatan || "";
        const rekKey = p.kd_rek6.slice(0, 17).trim();
        const srcRek = sourceRekMap.get(rekKey);
        const kdLo = srcRek?.map_lo?.trim();
        const loRek = kdLo ? targetRekMap.get(kdLo) : undefined;

        if (!loRek) {
          throw new Error(
            `Mapping rekening Pendapatan-LO (map_lo) untuk ${p.kd_rek6} (${p.nm_rek6}) belum lengkap di Master Rekening.`
          );
        }

        // Jurnal LO: D (Kas sesuai jenis SPB), K (Pendapatan LO)
        detailLines.push(
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: kasAccount.kd_rek6,
            nm_rek6: kasAccount.nm_rek6,
            rk: "D",
            debet: nilai,
            kredit: 0,
            jns_transaksi: "SPB",
            tabel: "14",
          },
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: loRek.kd_rek6,
            nm_rek6: loRek.nm_rek6,
            rk: "K",
            debet: 0,
            kredit: nilai,
            jns_transaksi: "SPB",
            tabel: "14",
          }
        );

        // Jurnal LRA: D (Estimasi Perubahan SAL), K (Pendapatan LRA)
        detailLines.push(
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: "3.1.02.05.01.0001",
            nm_rek6: "Estimasi Perubahan SAL",
            rk: "D",
            debet: nilai,
            kredit: 0,
            jns_transaksi: "SPB",
            tabel: "14",
          },
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: p.kd_rek6,
            nm_rek6: p.nm_rek6,
            rk: "K",
            debet: 0,
            kredit: nilai,
            jns_transaksi: "SPB",
            tabel: "14",
          }
        );
      }

      // 2. JURNAL BELANJA (Opsi B: sama seperti SP2D LS + pelunasan RK PPKD (D) / Kas jenis SPB (K))
      for (const b of belDetails) {
        const nilai = Number(b.nilai) || 0;
        const kdSub = b.kd_sub_kegiatan || "";
        const nmSub = b.nm_sub_kegiatan || "";
        const rekKey = b.kd_rek6.slice(0, 17).trim();
        const srcRek = sourceRekMap.get(rekKey);

        const isAset =
          b.kd_rek6.slice(0, 12) === "5.1.02.01.01" ||
          b.kd_rek6.slice(0, 12) === "5.1.02.01.02" ||
          b.kd_rek6 === "5.1.02.01.03.0001" ||
          b.kd_rek6.slice(0, 3) === "5.2";

        const kdLoOrUtang = isAset
          ? srcRek?.map_utang?.trim()
          : srcRek?.map_lo?.trim();
        const loOrUtangRek = kdLoOrUtang
          ? targetRekMap.get(kdLoOrUtang)
          : undefined;

        if (!loOrUtangRek) {
          throw new Error(
            `Mapping rekening (${isAset ? "map_utang" : "map_lo"}) untuk ${b.kd_rek6} (${b.nm_rek6}) belum lengkap di Master Rekening.`
          );
        }

        // Jurnal LO: D (Beban/Utang), K (RK PPKD)
        detailLines.push(
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: loOrUtangRek.kd_rek6,
            nm_rek6: loOrUtangRek.nm_rek6,
            rk: "D",
            debet: nilai,
            kredit: 0,
            jns_transaksi: "SPB",
            tabel: "14",
          },
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: "3.1.03.01.01.0001",
            nm_rek6: "RK PPKD",
            rk: "K",
            debet: 0,
            kredit: nilai,
            jns_transaksi: "SPB",
            tabel: "14",
          }
        );

        // Jurnal LRA: D (Belanja), K (Estimasi Perubahan SAL)
        detailLines.push(
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: b.kd_rek6,
            nm_rek6: b.nm_rek6,
            rk: "D",
            debet: nilai,
            kredit: 0,
            jns_transaksi: "SPB",
            tabel: "14",
          },
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: "3.1.02.05.01.0001",
            nm_rek6: "Estimasi Perubahan SAL",
            rk: "K",
            debet: 0,
            kredit: nilai,
            jns_transaksi: "SPB",
            tabel: "14",
          }
        );

        // Jurnal Pelunasan Kas sesuai jenis SPB: D (RK PPKD), K (Kas JKN/BOK/BOS)
        detailLines.push(
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: "3.1.03.01.01.0001",
            nm_rek6: "RK PPKD",
            rk: "D",
            debet: nilai,
            kredit: 0,
            jns_transaksi: "SPB",
            tabel: "14",
          },
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: kdSub,
            nm_sub_kegiatan: nmSub,
            kd_rek6: kasAccount.kd_rek6,
            nm_rek6: kasAccount.nm_rek6,
            rk: "K",
            debet: 0,
            kredit: nilai,
            jns_transaksi: "SPB",
            tabel: "14",
          }
        );
      }

      const totalDebet = detailLines.reduce(
        (sum, d) => sum + (Number(d.debet) || 0),
        0
      );
      const totalKredit = detailLines.reduce(
        (sum, d) => sum + (Number(d.kredit) || 0),
        0
      );

      await tx.trhmaping.create({
        data: {
          tahunAnggaran: row.tahunAnggaran,
          no_voucher: noVoucher,
          tgl_voucher: tglVoucher,
          kd_skpd: row.kd_skpd,
          nm_skpd: row.nm_skpd,
          kd_unit: unitInfo.kd_unit,
          nm_unit: unitInfo.nm_unit,
          keterangan,
          total_debet: totalDebet,
          total_kredit: totalKredit,
          jns_transaksi: "SPB",
          tabel: "14",
          details: {
            create: detailLines,
          },
        },
      });

      postedCount += 1;
    }

    return { postedCount };
  });
}

export async function unpostJurnalSpb(
  session: SessionPayload,
  ids: string[]
) {
  if (!isAkuntansiAuthorized(session, "spb")) {
    throw new Error("Akses ditolak untuk Batal Posting Jurnal SPB.");
  }

  const cleanIds = sanitizeIds(ids);
  if (cleanIds.length === 0) {
    throw new Error("Pilih minimal satu data SPB untuk dibatalkan postingnya.");
  }

  const restrictedSkpd = await getRestrictedSkpd(session);

  return prisma.$transaction(async (tx) => {
    const where: any = { id: { in: cleanIds } };
    if (restrictedSkpd) where.kd_skpd = restrictedSkpd;

    const allRows = await tx.trhsp2b.findMany({ where });
    if (allRows.length === 0) {
      throw new Error("Data SPB tidak ditemukan.");
    }

    const noVouchers = allRows.map((r) => `${r.no_sp2b.trim()}/14`);
    const existing = await tx.trhmaping.findMany({
      where: { no_voucher: { in: noVouchers } },
      select: { no_voucher: true },
    });

    if (existing.length === 0) {
      throw new Error("Tidak ada data SPB berstatus sudah posting yang dipilih.");
    }

    await tx.trhmaping.deleteMany({
      where: { no_voucher: { in: existing.map((e) => e.no_voucher) } },
    });

    return { unpostedCount: existing.length };
  });
}
