import { prisma } from "@/lib/prisma";
import { buildActiveOpdWhere } from "@/lib/opd-filter";
import { Prisma } from "@prisma/client";
import { SessionPayload } from "@/lib/session";

export function isBudAuthorized(session: SessionPayload): boolean {
  if (session.roleKode === "0" || session.roleKode === "SUPERADMIN") return true;
  if (session.roleKode === "1") return true; // BUD
  if (session.roleKode === "3") return true; // Bidang Perbendaharaan

  const perms = session.permissions || [];
  if (
    perms.includes("bud:read") ||
    perms.includes("bud:write") ||
    perms.includes("sp2d:read") ||
    perms.includes("sp2d:write")
  ) {
    return true;
  }
  return false;
}

export interface PenerimaanFilter {
  tahunAnggaran: number;
  opdId?: string;
  kd_skpd?: string;
  startDate?: string;
  endDate?: string;
  sumber_dana?: string;
  status_posting?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PenerimaanInput {
  id?: string;
  tahunAnggaran: number;
  no_bukti: string;
  tgl_bukti: string | Date;
  no_sts?: string | null;
  tgl_sts?: string | Date | null;
  opdId: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  unitKerjaId?: string | null;
  uraian: string;
  sumber_dana?: string | null;
  nama_penyetor?: string | null;
  alamat_penyetor?: string | null;
  jns_transaksi?: string | null;
  nama_bank?: string | null;
  rek_bank?: string | null;
  nilai?: number;
  status?: string;
  keterangan?: string | null;
  rincianRekening?: Array<{
    id?: string;
    kd_rek6: string;
    nm_rek6: string;
    kd_sub_kegiatan?: string | null;
    nm_sub_kegiatan?: string | null;
    nilai: number;
    keterangan?: string | null;
  }>;
}

/**
 * Service untuk Modul Bendahara Umum Daerah (BUD)
 */
export const budService = {
  // ---------------------------------------------------------------------------
  // 1. PENERIMAAN DAERAH (trhkasin & trdkasin)
  // ---------------------------------------------------------------------------
  async getPenerimaanList(filter: PenerimaanFilter) {
    const page = Math.max(1, filter.page || 1);
    const limit = Math.min(100, Math.max(1, filter.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.TrhkasinWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
    };

    if (filter.opdId && filter.opdId !== "ALL") {
      where.opdId = filter.opdId;
    }
    if (filter.kd_skpd && filter.kd_skpd !== "ALL") {
      where.kd_skpd = filter.kd_skpd;
    }
    if (filter.sumber_dana && filter.sumber_dana !== "ALL") {
      where.sumber_dana = filter.sumber_dana;
    }
    if (filter.status_posting === "BELUM") {
      where.posting = 0;
    } else if (filter.status_posting === "SUDAH") {
      where.posting = 1;
    }

    if (filter.startDate || filter.endDate) {
      where.tgl_bukti = {};
      if (filter.startDate) {
        where.tgl_bukti.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        where.tgl_bukti.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    if (filter.search && filter.search.trim()) {
      const q = filter.search.trim();
      where.OR = [
        { no_bukti: { contains: q, mode: "insensitive" } },
        { no_sts: { contains: q, mode: "insensitive" } },
        { uraian: { contains: q, mode: "insensitive" } },
        { nm_skpd: { contains: q, mode: "insensitive" } },
        { nama_penyetor: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, data, stats] = await Promise.all([
      prisma.trhkasin.count({ where }),
      prisma.trhkasin.findMany({
        where,
        include: {
          rincianRekening: true,
          opd: {
            select: { id: true, kd_skpd: true, nm_skpd: true },
          },
        },
        orderBy: [{ tgl_bukti: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.trhkasin.aggregate({
        where,
        _sum: { nilai: true },
        _count: { id: true },
      }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary: {
        totalNilai: stats._sum.nilai ? Number(stats._sum.nilai) : 0,
        totalTransaksi: stats._count.id || 0,
      },
    };
  },

  async getPenerimaanDetail(id: string) {
    const data = await prisma.trhkasin.findUnique({
      where: { id },
      include: {
        rincianRekening: true,
        opd: true,
      },
    });

    if (!data) {
      throw new Error("Data Penerimaan Daerah tidak ditemukan");
    }

    return data;
  },

  async generateNoKas(tahun: number, kd_unit: string = "BUD") {
    const cleanUnit = (kd_unit || "BUD").replace(/[^a-zA-Z0-9.-]/g, "");
    const count = await prisma.trhkasin.count({
      where: { tahunAnggaran: tahun },
    });
    const urut = String(count + 1).padStart(5, "0");
    return `${urut}/${cleanUnit}/KAS-IN/${tahun}`;
  },

  async savePenerimaan(input: PenerimaanInput) {
    const { id, rincianRekening = [], ...payload } = input;

    // Ambil data OPD
    const opd = await prisma.opd.findUnique({
      where: { id: payload.opdId },
      select: { id: true, kd_skpd: true, nm_skpd: true },
    });

    if (!opd) {
      throw new Error("OPD tidak valid atau tidak ditemukan");
    }

    const totalNilai = rincianRekening.reduce(
      (sum, item) => sum + (Number(item.nilai) || 0),
      0
    );

    const tglKas = new Date(payload.tgl_bukti);
    const tglSts = payload.tgl_sts ? new Date(payload.tgl_sts) : null;

    if (id) {
      // Update
      const result = await prisma.$transaction(async (tx) => {
        // Hapus rincian lama
        await tx.trdkasin.deleteMany({
          where: { kasinId: id },
        });

        const updated = await tx.trhkasin.update({
          where: { id },
          data: {
            tahunAnggaran: payload.tahunAnggaran,
            no_bukti: payload.no_bukti,
            tgl_bukti: tglKas,
            no_sts: payload.no_sts,
            tgl_sts: tglSts,
            kd_skpd: opd.kd_skpd,
            nm_skpd: opd.nm_skpd,
            opdId: opd.id,
            kd_unit: payload.kd_unit,
            nm_unit: payload.nm_unit,
            unitKerjaId: payload.unitKerjaId,
            uraian: payload.uraian,
            sumber_dana: payload.sumber_dana || "PAD",
            nama_penyetor: payload.nama_penyetor,
            alamat_penyetor: payload.alamat_penyetor,
            jns_transaksi: payload.jns_transaksi ?? payload.nama_bank,
            nilai: new Prisma.Decimal(totalNilai),
            status: payload.status || "TERIMA",
            keterangan: payload.keterangan,
            rincianRekening: {
              create: rincianRekening.map((r) => ({
                no_bukti: payload.no_bukti,
                kd_rek6: r.kd_rek6,
                nm_rek6: r.nm_rek6,
                kd_sub_kegiatan: r.kd_sub_kegiatan,
                nm_sub_kegiatan: r.nm_sub_kegiatan,
                nilai: new Prisma.Decimal(r.nilai || 0),
                keterangan: r.keterangan,
              })),
            },
          },
          include: {
            rincianRekening: true,
          },
        });

        return updated;
      });

      return result;
    } else {
      // Create New
      const noKas =
        payload.no_bukti && payload.no_bukti.trim()
          ? payload.no_bukti.trim()
          : await this.generateNoKas(payload.tahunAnggaran, payload.kd_unit || opd.kd_skpd);

      const created = await prisma.trhkasin.create({
        data: {
          tahunAnggaran: payload.tahunAnggaran,
          no_bukti: noKas,
          tgl_bukti: tglKas,
          no_sts: payload.no_sts,
          tgl_sts: tglSts,
          kd_skpd: opd.kd_skpd,
          nm_skpd: opd.nm_skpd,
          opdId: opd.id,
          kd_unit: payload.kd_unit,
          nm_unit: payload.nm_unit,
          unitKerjaId: payload.unitKerjaId,
          uraian: payload.uraian,
          sumber_dana: payload.sumber_dana || "PAD",
          nama_penyetor: payload.nama_penyetor,
          alamat_penyetor: payload.alamat_penyetor,
          jns_transaksi: payload.jns_transaksi ?? payload.nama_bank,
          nilai: new Prisma.Decimal(totalNilai),
          status: payload.status || "TERIMA",
          keterangan: payload.keterangan,
          rincianRekening: {
            create: rincianRekening.map((r) => ({
              no_bukti: noKas,
              kd_rek6: r.kd_rek6,
              nm_rek6: r.nm_rek6,
              kd_sub_kegiatan: r.kd_sub_kegiatan,
              nm_sub_kegiatan: r.nm_sub_kegiatan,
              nilai: new Prisma.Decimal(r.nilai || 0),
              keterangan: r.keterangan,
            })),
          },
        },
        include: {
          rincianRekening: true,
        },
      });

      return created;
    }
  },

  async deletePenerimaan(id: string) {
    const existing = await prisma.trhkasin.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new Error("Data Penerimaan Daerah tidak ditemukan");
    }

    return await prisma.trhkasin.delete({
      where: { id },
    });
  },

  async postJurnalPenerimaanBud(ids: string[]) {
    const cleanIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
    if (cleanIds.length === 0) {
      throw new Error("Pilih minimal satu data penerimaan untuk diposting.");
    }

    return await prisma.$transaction(async (tx) => {
      const rows = await tx.trhkasin.findMany({
        where: { id: { in: cleanIds } },
        include: { rincianRekening: true },
        orderBy: [{ tgl_bukti: "asc" }, { no_bukti: "asc" }],
      });

      if (rows.length === 0) {
        throw new Error("Data Penerimaan Daerah tidak ditemukan.");
      }

      const unpostedRows = rows.filter((r) => (Number(r.posting) || 0) !== 1);
      if (unpostedRows.length === 0) {
        throw new Error("Semua data penerimaan yang dipilih sudah berstatus Sudah Posting.");
      }

      let postedCount = 0;
      const vouchers: string[] = [];

      for (const row of unpostedRows) {
        const rawNo = (row.no_sts || row.no_bukti || "").trim();
        const noVoucher = `${rawNo}/15`;
        const tglVoucher = row.tgl_sts || row.tgl_bukti;
        const keterangan = row.uraian || row.keterangan || "";
        const rincianSum = row.rincianRekening.reduce(
          (sum, d) => sum + (Number(d.nilai) || 0),
          0
        );
        const nilai =
          row.rincianRekening.length > 0 ? rincianSum : Number(row.nilai) || 0;

        const existingMaping = await tx.trhmaping.findUnique({
          where: { no_voucher: noVoucher },
          select: { id: true, tabel: true, jns_transaksi: true },
        });
        if (existingMaping) {
          throw new Error(
            `No. Voucher ${noVoucher} sudah terdaftar di tabel jurnal (trhmaping).`
          );
        }

        await tx.trhmaping.create({
          data: {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: row.kd_unit || null,
            nm_unit: row.nm_unit || null,
            keterangan,
            total_debet: new Prisma.Decimal(nilai),
            total_kredit: new Prisma.Decimal(nilai),
            jns_transaksi: "PPKD",
            tabel: "15",
            posting: 1,
            details: {
              create: [
                {
                  tahunAnggaran: row.tahunAnggaran,
                  no_voucher: noVoucher,
                  tgl_voucher: tglVoucher,
                  kd_skpd: row.kd_skpd,
                  nm_skpd: row.nm_skpd,
                  kd_unit: row.kd_unit || null,
                  nm_unit: row.nm_unit || null,
                  keterangan,
                  kdsub_kegiatan: "",
                  nm_sub_kegiatan: "",
                  kd_rek6: "1.1.01.01.01.0001",
                  nm_rek6: "Kas di Kas Daerah",
                  rk: "D",
                  debet: new Prisma.Decimal(nilai),
                  kredit: new Prisma.Decimal(0),
                  jns_transaksi: "PPKD",
                  tabel: "15",
                },
                {
                  tahunAnggaran: row.tahunAnggaran,
                  no_voucher: noVoucher,
                  tgl_voucher: tglVoucher,
                  kd_skpd: row.kd_skpd,
                  nm_skpd: row.nm_skpd,
                  kd_unit: row.kd_unit || null,
                  nm_unit: row.nm_unit || null,
                  keterangan,
                  kdsub_kegiatan: "",
                  nm_sub_kegiatan: "",
                  kd_rek6: "1.1.13.01.01.0001",
                  nm_rek6: "RK SKPD",
                  rk: "K",
                  debet: new Prisma.Decimal(0),
                  kredit: new Prisma.Decimal(nilai),
                  jns_transaksi: "PPKD",
                  tabel: "15",
                },
              ],
            },
          },
        });

        await tx.trhkasin.update({
          where: { id: row.id },
          data: { posting: 1 },
        });

        postedCount += 1;
        vouchers.push(noVoucher);
      }

      return { postedCount, vouchers };
    });
  },

  async unpostJurnalPenerimaanBud(ids: string[]) {
    const cleanIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
    if (cleanIds.length === 0) {
      throw new Error("Pilih minimal satu data penerimaan untuk dibatalkan postingnya.");
    }

    return await prisma.$transaction(async (tx) => {
      const rows = await tx.trhkasin.findMany({
        where: { id: { in: cleanIds }, posting: 1 },
        orderBy: [{ tgl_bukti: "asc" }, { no_bukti: "asc" }],
      });

      if (rows.length === 0) {
        throw new Error(
          "Tidak ada data penerimaan berstatus Sudah Posting pada pilihan tersebut."
        );
      }

      let unpostedCount = 0;

      for (const row of rows) {
        const rawNo = (row.no_sts || row.no_bukti || "").trim();
        const noVoucher = `${rawNo}/15`;

        // Hapus hanya jurnal yang dihasilkan dari posting ini (tabel='15', jns_transaksi='PPKD')
        await tx.trdmaping.deleteMany({
          where: {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tabel: "15",
            jns_transaksi: "PPKD",
          },
        });
        await tx.trhmaping.deleteMany({
          where: {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tabel: "15",
            jns_transaksi: "PPKD",
          },
        });

        await tx.trhkasin.update({
          where: { id: row.id },
          data: { posting: 0 },
        });

        unpostedCount += 1;
      }

      return { unpostedCount };
    });
  },

  async getJurnalDetailPenerimaanBud(id: string) {
    const kasin = await prisma.trhkasin.findUnique({
      where: { id },
      select: {
        id: true,
        tahunAnggaran: true,
        no_bukti: true,
        tgl_bukti: true,
        no_sts: true,
        tgl_sts: true,
        kd_skpd: true,
        nm_skpd: true,
        uraian: true,
        keterangan: true,
        nilai: true,
        posting: true,
      },
    });
    if (!kasin) {
      throw new Error("Data Penerimaan Daerah tidak ditemukan");
    }

    const rawNo = (kasin.no_sts || kasin.no_bukti || "").trim();
    const noVoucher = `${rawNo}/15`;

    const jurnal = await prisma.trhmaping.findFirst({
      where: {
        tahunAnggaran: kasin.tahunAnggaran,
        no_voucher: noVoucher,
        tabel: "15",
        jns_transaksi: "PPKD",
      },
      include: {
        details: {
          orderBy: [{ rk: "asc" }, { kd_rek6: "asc" }],
        },
      },
    });

    return {
      kasin,
      noVoucher,
      jurnal,
    };
  },

  // ---------------------------------------------------------------------------
  // 2. PENGELUARAN DAERAH (Daftar SP2D yang Cair)
  // ---------------------------------------------------------------------------
  async getPengeluaranList(filter: {
    tahunAnggaran: number;
    opdId?: string;
    startDate?: string;
    endDate?: string;
    jenis_sp2d?: string;
    status_posting?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, filter.page || 1);
    const limit = Math.min(100, Math.max(1, filter.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.Trhsp2dWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
      status: "CAIR", // Khusus daftar SP2D yang telah cair
    };

    if (filter.opdId && filter.opdId !== "ALL") {
      where.opdId = filter.opdId;
    }
    if (filter.jenis_sp2d && filter.jenis_sp2d !== "ALL") {
      where.jenis_sp2d = filter.jenis_sp2d;
    }
    if (filter.status_posting === "BELUM") {
      where.posting = 0;
    } else if (filter.status_posting === "SUDAH") {
      where.posting = 1;
    }

    if (filter.startDate || filter.endDate) {
      where.tgl_cair = {};
      if (filter.startDate) {
        where.tgl_cair.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        where.tgl_cair.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    if (filter.search && filter.search.trim()) {
      const q = filter.search.trim();
      where.OR = [
        { no_sp2d: { contains: q, mode: "insensitive" } },
        { no_spm: { contains: q, mode: "insensitive" } },
        { no_spp: { contains: q, mode: "insensitive" } },
        { no_transaksi_bank: { contains: q, mode: "insensitive" } },
        { keperluan: { contains: q, mode: "insensitive" } },
        { nm_skpd: { contains: q, mode: "insensitive" } },
        { nama_penerima: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, data, stats] = await Promise.all([
      prisma.trhsp2d.count({ where }),
      prisma.trhsp2d.findMany({
        where,
        include: {
          opd: {
            select: { id: true, kd_skpd: true, nm_skpd: true },
          },
          spm: {
            select: {
              id: true,
              potongan: true,
            },
          },
          spp: {
            select: {
              id: true,
              rincian: true,
            },
          },
        },
        orderBy: [{ tgl_cair: "desc" }, { no_sp2d: "desc" }],
        skip,
        take: limit,
      }),
      prisma.trhsp2d.aggregate({
        where,
        _sum: {
          nilai: true,
          nilai_potongan: true,
          nilai_bersih: true,
        },
        _count: { id: true },
      }),
    ]);

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary: {
        totalBruto: stats._sum.nilai ? Number(stats._sum.nilai) : 0,
        totalPotongan: stats._sum.nilai_potongan
          ? Number(stats._sum.nilai_potongan)
          : 0,
        totalNetto: stats._sum.nilai_bersih
          ? Number(stats._sum.nilai_bersih)
          : 0,
        totalSp2dCair: stats._count.id || 0,
      },
    };
  },

  async postJurnalPengeluaranBud(ids: string[]) {
    const cleanIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
    if (cleanIds.length === 0) {
      throw new Error("Pilih minimal satu SP2D untuk diposting.");
    }

    const NIHIL_TYPES = ["GU_NIHIL", "GU-NIHIL", "TU_NIHIL", "TU-NIHIL"];

    return await prisma.$transaction(async (tx) => {
      const rows = await tx.trhsp2d.findMany({
        where: { id: { in: cleanIds } },
        orderBy: [{ tgl_sp2d: "asc" }, { no_sp2d: "asc" }],
      });

      if (rows.length === 0) {
        throw new Error("Data SP2D tidak ditemukan.");
      }

      const eligibleRows = rows.filter(
        (r) => !NIHIL_TYPES.includes((r.jenis_sp2d || "").toUpperCase())
      );
      if (eligibleRows.length === 0) {
        throw new Error(
          "SP2D jenis GU-NIHIL dan TU-NIHIL dikecualikan dari posting jurnal pengeluaran BUD."
        );
      }

      const unpostedRows = eligibleRows.filter((r) => (Number(r.posting) || 0) !== 1);
      if (unpostedRows.length === 0) {
        throw new Error("Semua SP2D yang dipilih sudah berstatus Sudah Posting.");
      }

      let postedCount = 0;
      const vouchers: string[] = [];

      for (const row of unpostedRows) {
        const noVoucher = `${row.no_sp2d.trim()}/16`;
        const tglVoucher = row.tgl_sp2d;
        const keterangan = row.keperluan || "";
        const nilai = Number(row.nilai) || 0;

        const existingMaping = await tx.trhmaping.findUnique({
          where: { no_voucher: noVoucher },
          select: { id: true },
        });
        if (existingMaping) {
          throw new Error(
            `No. Voucher ${noVoucher} sudah terdaftar di tabel jurnal (trhmaping).`
          );
        }

        await tx.trhmaping.create({
          data: {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: tglVoucher,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: row.kd_unit || null,
            nm_unit: row.nm_unit || null,
            keterangan,
            total_debet: new Prisma.Decimal(nilai),
            total_kredit: new Prisma.Decimal(nilai),
            jns_transaksi: "PPKD",
            tabel: "16",
            posting: 1,
            details: {
              create: [
                {
                  tahunAnggaran: row.tahunAnggaran,
                  no_voucher: noVoucher,
                  tgl_voucher: tglVoucher,
                  kd_skpd: row.kd_skpd,
                  nm_skpd: row.nm_skpd,
                  kd_unit: row.kd_unit || null,
                  nm_unit: row.nm_unit || null,
                  keterangan,
                  kdsub_kegiatan: "",
                  nm_sub_kegiatan: "",
                  kd_rek6: "1.1.13.01.01.0001",
                  nm_rek6: "RK SKPD",
                  rk: "D",
                  debet: new Prisma.Decimal(nilai),
                  kredit: new Prisma.Decimal(0),
                  jns_transaksi: "PPKD",
                  tabel: "16",
                },
                {
                  tahunAnggaran: row.tahunAnggaran,
                  no_voucher: noVoucher,
                  tgl_voucher: tglVoucher,
                  kd_skpd: row.kd_skpd,
                  nm_skpd: row.nm_skpd,
                  kd_unit: row.kd_unit || null,
                  nm_unit: row.nm_unit || null,
                  keterangan,
                  kdsub_kegiatan: "",
                  nm_sub_kegiatan: "",
                  kd_rek6: "1.1.01.01.01.0001",
                  nm_rek6: "Kas di Kas Daerah",
                  rk: "K",
                  debet: new Prisma.Decimal(0),
                  kredit: new Prisma.Decimal(nilai),
                  jns_transaksi: "PPKD",
                  tabel: "16",
                },
              ],
            },
          },
        });

        await tx.trhsp2d.update({
          where: { id: row.id },
          data: { posting: 1 },
        });

        postedCount += 1;
        vouchers.push(noVoucher);
      }

      return { postedCount, vouchers };
    });
  },

  async unpostJurnalPengeluaranBud(ids: string[]) {
    const cleanIds = Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
    if (cleanIds.length === 0) {
      throw new Error("Pilih minimal satu SP2D untuk dibatalkan postingnya.");
    }

    return await prisma.$transaction(async (tx) => {
      const rows = await tx.trhsp2d.findMany({
        where: { id: { in: cleanIds }, posting: 1 },
        orderBy: [{ tgl_sp2d: "asc" }, { no_sp2d: "asc" }],
      });

      if (rows.length === 0) {
        throw new Error(
          "Tidak ada SP2D berstatus Sudah Posting pada pilihan tersebut."
        );
      }

      let unpostedCount = 0;

      for (const row of rows) {
        const noVoucher = `${row.no_sp2d.trim()}/16`;

        // Hapus hanya jurnal yang dihasilkan dari posting ini (tabel='16', jns_transaksi='PPKD')
        await tx.trdmaping.deleteMany({
          where: {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tabel: "16",
            jns_transaksi: "PPKD",
          },
        });
        await tx.trhmaping.deleteMany({
          where: {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tabel: "16",
            jns_transaksi: "PPKD",
          },
        });

        await tx.trhsp2d.update({
          where: { id: row.id },
          data: { posting: 0 },
        });

        unpostedCount += 1;
      }

      return { unpostedCount };
    });
  },

  async getJurnalDetailPengeluaranBud(id: string) {
    const sp2d = await prisma.trhsp2d.findUnique({
      where: { id },
      select: {
        id: true,
        tahunAnggaran: true,
        no_sp2d: true,
        tgl_sp2d: true,
        kd_skpd: true,
        nm_skpd: true,
        jenis_sp2d: true,
        keperluan: true,
        nilai: true,
        posting: true,
      },
    });
    if (!sp2d) {
      throw new Error("Data SP2D tidak ditemukan");
    }

    const noVoucher = `${sp2d.no_sp2d.trim()}/16`;

    const jurnal = await prisma.trhmaping.findFirst({
      where: {
        tahunAnggaran: sp2d.tahunAnggaran,
        no_voucher: noVoucher,
        tabel: "16",
        jns_transaksi: "PPKD",
      },
      include: {
        details: {
          orderBy: [{ rk: "asc" }, { kd_rek6: "asc" }],
        },
      },
    });

    return {
      sp2d,
      noVoucher,
      jurnal,
    };
  },

  // ---------------------------------------------------------------------------
  // 3. BUKU KAS UMUM DAERAH (BKU BUD)
  // Menyatukan seluruh mutasi Penerimaan (Kas Masuk) & Pengeluaran SP2D (Kas Keluar)
  // ---------------------------------------------------------------------------
  async getBkuBud(filter: {
    tahunAnggaran: number;
    startDate?: string;
    endDate?: string;
    opdId?: string;
  }) {
    // 1. Saldo Awal (Saldo Awal Kasda + Transaksi sebelum startDate)
    let saldoAwalPenerimaan = 0;
    let saldoAwalPengeluaran = 0;
    const isAllOpd = !filter.opdId || filter.opdId === "ALL";

    const saldoKasdaRecord = await prisma.saldoKasda.findUnique({
      where: { tahunAnggaran: filter.tahunAnggaran },
    });
    const saldoAwalKasda =
      isAllOpd && saldoKasdaRecord ? Number(saldoKasdaRecord.nilai) || 0 : 0;

    if (filter.startDate) {
      const prevDate = new Date(`${filter.startDate}T00:00:00.000Z`);

      const [prevIn, prevOut] = await Promise.all([
        prisma.trhkasin.aggregate({
          where: {
            tahunAnggaran: filter.tahunAnggaran,
            status: { not: "BATAL" },
            tgl_bukti: { lt: prevDate },
            ...(filter.opdId && filter.opdId !== "ALL"
              ? { opdId: filter.opdId }
              : {}),
          },
          _sum: { nilai: true },
        }),
        prisma.trhsp2d.aggregate({
          where: {
            tahunAnggaran: filter.tahunAnggaran,
            status: "CAIR",
            tgl_cair: { lt: prevDate },
            jenis_sp2d: {
              notIn: ["TU_NIHIL", "GU_NIHIL", "TU-NIHIL", "GU-NIHIL"],
            },
            ...(filter.opdId && filter.opdId !== "ALL"
              ? { opdId: filter.opdId }
              : {}),
          },
          _sum: { nilai_bersih: true },
        }),
      ]);

      saldoAwalPenerimaan = prevIn._sum.nilai ? Number(prevIn._sum.nilai) : 0;
      saldoAwalPengeluaran = prevOut._sum.nilai_bersih
        ? Number(prevOut._sum.nilai_bersih)
        : 0;
    }

    const saldoAwal =
      Math.round(
        (saldoAwalKasda + saldoAwalPenerimaan - saldoAwalPengeluaran) * 100
      ) / 100;

    // 2. Transaksi Penerimaan dalam periode
    const whereIn: Prisma.TrhkasinWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
      status: { not: "BATAL" },
    };
    if (filter.opdId && filter.opdId !== "ALL") {
      whereIn.opdId = filter.opdId;
    }
    if (filter.startDate || filter.endDate) {
      whereIn.tgl_bukti = {};
      if (filter.startDate) {
        whereIn.tgl_bukti.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        whereIn.tgl_bukti.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    // 3. Transaksi Pengeluaran (SP2D Cair) dalam periode
    const whereOut: Prisma.Trhsp2dWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
      status: "CAIR",
    };
    if (filter.opdId && filter.opdId !== "ALL") {
      whereOut.opdId = filter.opdId;
    }
    if (filter.startDate || filter.endDate) {
      whereOut.tgl_cair = {};
      if (filter.startDate) {
        whereOut.tgl_cair.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        whereOut.tgl_cair.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    const [listIn, listOut] = await Promise.all([
      prisma.trhkasin.findMany({
        where: whereIn,
        include: {
          opd: { select: { kd_skpd: true, nm_skpd: true } },
          rincianRekening: true,
        },
        orderBy: { tgl_bukti: "asc" },
      }),
      prisma.trhsp2d.findMany({
        where: whereOut,
        include: {
          opd: { select: { kd_skpd: true, nm_skpd: true } },
        },
        orderBy: { tgl_cair: "asc" },
      }),
    ]);

    // Format mutasi
    interface BkuItem {
      id: string;
      tanggal: Date;
      no_bukti: string;
      no_bukti_penerimaan: string;
      no_bukti_pengeluaran: string;
      ref: string;
      jenis: "PENERIMAAN" | "PENGELUARAN";
      uraian: string;
      skpd: string;
      debit: number; // Masuk
      kredit: number; // Keluar
      pengeluaran_up: number;
      pengeluaran_tu: number;
      pengeluaran_gu: number;
      pengeluaran_ls_barjas: number;
      pengeluaran_ls_gaji: number;
      pengeluaran_ls_ppkd: number;
      saldo: number;
      sumber_dana?: string | null;
      no_rek?: string | null;
    }

    const combined: Array<Omit<BkuItem, "saldo">> = [];

    listIn.forEach((item) => {
      const noSts = item.no_sts || item.no_bukti;
      combined.push({
        id: `IN-${item.id}`,
        tanggal: item.tgl_bukti,
        no_bukti: noSts,
        no_bukti_penerimaan: noSts,
        no_bukti_pengeluaran: "",
        ref: item.no_bukti,
        jenis: "PENERIMAAN",
        uraian: item.uraian,
        skpd: item.nm_skpd,
        debit: Number(item.nilai) || 0,
        kredit: 0,
        pengeluaran_up: 0,
        pengeluaran_tu: 0,
        pengeluaran_gu: 0,
        pengeluaran_ls_barjas: 0,
        pengeluaran_ls_gaji: 0,
        pengeluaran_ls_ppkd: 0,
        sumber_dana: item.sumber_dana,
        no_rek: "-",
      });
    });

    listOut.forEach((item) => {
      const jns = (item.jenis_sp2d || "").toUpperCase().replace(/-/g, "_");
      const isNihil = jns === "TU_NIHIL" || jns === "GU_NIHIL";
      const val = isNihil ? 0 : Number(item.nilai_bersih) || 0;

      let pengeluaran_up = 0;
      let pengeluaran_tu = 0;
      let pengeluaran_gu = 0;
      let pengeluaran_ls_barjas = 0;
      let pengeluaran_ls_gaji = 0;
      let pengeluaran_ls_ppkd = 0;

      if (jns === "UP" || jns === "UP_KKPD") {
        pengeluaran_up = val;
      } else if (jns === "TU" || jns === "TU_NIHIL") {
        pengeluaran_tu = val;
      } else if (jns === "GU" || jns === "GU_KKPD" || jns === "GU_NIHIL") {
        pengeluaran_gu = val;
      } else if (jns === "LS_BARANG_JASA" || jns === "LS_BARJAS") {
        pengeluaran_ls_barjas = val;
      } else if (jns === "LS_GAJI") {
        pengeluaran_ls_gaji = val;
      } else {
        pengeluaran_ls_ppkd = val;
      }

      combined.push({
        id: `OUT-${item.id}`,
        tanggal: item.tgl_cair || item.tgl_sp2d,
        no_bukti: item.no_sp2d,
        no_bukti_penerimaan: "",
        no_bukti_pengeluaran: item.no_sp2d,
        ref: item.no_sp2d,
        jenis: "PENGELUARAN",
        uraian: item.keperluan,
        skpd: item.nm_skpd,
        debit: 0,
        kredit: val,
        pengeluaran_up,
        pengeluaran_tu,
        pengeluaran_gu,
        pengeluaran_ls_barjas,
        pengeluaran_ls_gaji,
        pengeluaran_ls_ppkd,
        sumber_dana: item.jenis_sp2d,
        no_rek: item.rek_bank_pembayar,
      });
    });

    // Urutkan berdasarkan tanggal ascending
    combined.sort(
      (a, b) => new Date(a.tanggal).getTime() - new Date(b.tanggal).getTime()
    );

    // Hitung running balance & total per kolom pengeluaran
    let runningSaldo = saldoAwal;
    let totalPenerimaan = 0;
    let totalPengeluaran = 0;
    let totalUp = 0;
    let totalTu = 0;
    let totalGu = 0;
    let totalLsBarjas = 0;
    let totalLsGaji = 0;
    let totalLsPpkd = 0;

    const bkuItems: BkuItem[] = combined.map((item) => {
      totalPenerimaan += item.debit;
      totalPengeluaran += item.kredit;
      totalUp += item.pengeluaran_up;
      totalTu += item.pengeluaran_tu;
      totalGu += item.pengeluaran_gu;
      totalLsBarjas += item.pengeluaran_ls_barjas;
      totalLsGaji += item.pengeluaran_ls_gaji;
      totalLsPpkd += item.pengeluaran_ls_ppkd;
      runningSaldo =
        Math.round((runningSaldo + item.debit - item.kredit) * 100) / 100;
      return {
        ...item,
        saldo: runningSaldo,
      };
    });

    const saldoAkhir =
      Math.round((saldoAwal + totalPenerimaan - totalPengeluaran) * 100) / 100;

    return {
      saldoAwal,
      saldoAwalKasda: saldoKasdaRecord ? Number(saldoKasdaRecord.nilai) || 0 : 0,
      totalPenerimaan,
      totalPengeluaran,
      totalUp,
      totalTu,
      totalGu,
      totalLsBarjas,
      totalLsGaji,
      totalLsPpkd,
      saldoAkhir,
      items: bkuItems,
    };
  },

  // ---------------------------------------------------------------------------
  // 3B. SALDO KASDA (Saldo Awal Kas Daerah per Tahun Anggaran)
  // ---------------------------------------------------------------------------
  async getSaldoKasdaList() {
    const rows = await prisma.saldoKasda.findMany({
      orderBy: { tahunAnggaran: "desc" },
    });
    return rows.map((r) => ({
      id: r.id,
      tahunAnggaran: r.tahunAnggaran,
      nilai: Number(r.nilai) || 0,
      keterangan: r.keterangan || "",
      updatedBy: r.updatedBy || "",
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  },

  async upsertSaldoKasda(data: {
    tahunAnggaran: number;
    nilai: number;
    keterangan?: string;
    updatedBy?: string;
  }) {
    const row = await prisma.saldoKasda.upsert({
      where: { tahunAnggaran: data.tahunAnggaran },
      create: {
        tahunAnggaran: data.tahunAnggaran,
        nilai: data.nilai,
        keterangan: data.keterangan || null,
        updatedBy: data.updatedBy || null,
      },
      update: {
        nilai: data.nilai,
        keterangan: data.keterangan || null,
        updatedBy: data.updatedBy || null,
      },
    });
    return {
      id: row.id,
      tahunAnggaran: row.tahunAnggaran,
      nilai: Number(row.nilai) || 0,
      keterangan: row.keterangan || "",
      updatedBy: row.updatedBy || "",
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },

  async deleteSaldoKasda(id: string) {
    return prisma.saldoKasda.delete({
      where: { id },
    });
  },

  // ---------------------------------------------------------------------------
  // 4. DTH DAN RTH (Daftar & Rekapitulasi Transaksi Harian Belanja & Potongan Pajak)
  // ---------------------------------------------------------------------------
  async getDthRth(filter: {
    tahunAnggaran: number;
    startDate?: string;
    endDate?: string;
    opdId?: string;
  }) {
    const where: Prisma.Trhsp2dWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
      status: "CAIR",
    };

    if (filter.opdId && filter.opdId !== "ALL") {
      where.opdId = filter.opdId;
    }
    if (filter.startDate || filter.endDate) {
      where.tgl_cair = {};
      if (filter.startDate) {
        where.tgl_cair.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        where.tgl_cair.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    const sp2dList = await prisma.trhsp2d.findMany({
      where,
      include: {
        opd: { select: { kd_skpd: true, nm_skpd: true } },
        spm: {
          select: {
            id: true,
            potongan: true,
          },
        },
      },
      orderBy: { tgl_cair: "asc" },
    });

    // DTH: Daftar Transaksi Harian Belanja SP2D Cair
    const dthItems = sp2dList.map((s, idx) => ({
      noUrut: idx + 1,
      id: s.id,
      tgl_cair: s.tgl_cair,
      no_sp2d: s.no_sp2d,
      no_spm: s.no_spm,
      kd_skpd: s.kd_skpd,
      nm_skpd: s.nm_skpd,
      nama_penerima: s.nama_penerima,
      npwp_penerima: s.npwp_penerima,
      keperluan: s.keperluan,
      nilai_bruto: Number(s.nilai) || 0,
      nilai_potongan: Number(s.nilai_potongan) || 0,
      nilai_netto: Number(s.nilai_bersih) || 0,
      no_transaksi_bank: s.no_transaksi_bank,
      potongan: ((s as any).spm?.potongan || []).map((p: any) => ({
        kd_rek6: p.kd_rek6,
        nm_rek6: p.nm_rek6,
        id_billing: p.id_billing,
        nilai: Number(p.nilai) || 0,
      })),
    }));

    // RTH: Rekapitulasi Pemotongan Pajak / Potongan Lainnya
    const rthMap = new Map<
      string,
      {
        kd_rek6: string;
        nm_rek6: string;
        jumlahTransaksi: number;
        totalNilai: number;
        billingCount: number;
      }
    >();

    sp2dList.forEach((s) => {
      const pots = (s as any).spm?.potongan || [];
      pots.forEach((p: any) => {
        const existing = rthMap.get(p.kd_rek6) || {
          kd_rek6: p.kd_rek6,
          nm_rek6: p.nm_rek6,
          jumlahTransaksi: 0,
          totalNilai: 0,
          billingCount: 0,
        };
        existing.jumlahTransaksi += 1;
        existing.totalNilai += Number(p.nilai) || 0;
        if (p.id_billing && p.id_billing.trim()) {
          existing.billingCount += 1;
        }
        rthMap.set(p.kd_rek6, existing);
      });
    });

    const rthItems = Array.from(rthMap.values()).sort(
      (a, b) => b.totalNilai - a.totalNilai
    );

    const summary = {
      totalTransaksiSp2d: dthItems.length,
      totalBruto: dthItems.reduce((acc, c) => acc + c.nilai_bruto, 0),
      totalPotongan: dthItems.reduce((acc, c) => acc + c.nilai_potongan, 0),
      totalNetto: dthItems.reduce((acc, c) => acc + c.nilai_netto, 0),
    };

    return {
      dth: dthItems,
      rth: rthItems,
      summary,
    };
  },

  // ---------------------------------------------------------------------------
  // 5. REKAPITULASI PENERIMAAN DAERAH
  // ---------------------------------------------------------------------------
  async getRekapPenerimaan(filter: {
    tahunAnggaran: number;
    startDate?: string;
    endDate?: string;
  }) {
    const where: Prisma.TrhkasinWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
      status: { not: "BATAL" },
    };

    if (filter.startDate || filter.endDate) {
      where.tgl_bukti = {};
      if (filter.startDate) {
        where.tgl_bukti.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        where.tgl_bukti.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    const kasList = await prisma.trhkasin.findMany({
      where,
      include: {
        rincianRekening: true,
      },
    });

    // 1. Rekap Per OPD
    const opdMap = new Map<
      string,
      {
        kd_skpd: string;
        nm_skpd: string;
        totalTransaksi: number;
        totalNilai: number;
      }
    >();

    // 2. Rekap Per Sumber Dana
    const sumberMap = new Map<
      string,
      {
        sumber_dana: string;
        totalTransaksi: number;
        totalNilai: number;
      }
    >();

    // 3. Rekap Per Rekening Pendapatan
    const rekMap = new Map<
      string,
      {
        kd_rek6: string;
        nm_rek6: string;
        totalNilai: number;
        count: number;
      }
    >();

    kasList.forEach((k) => {
      const val = Number(k.nilai) || 0;

      // OPD
      const opdExisting = opdMap.get(k.kd_skpd) || {
        kd_skpd: k.kd_skpd,
        nm_skpd: k.nm_skpd,
        totalTransaksi: 0,
        totalNilai: 0,
      };
      opdExisting.totalTransaksi += 1;
      opdExisting.totalNilai += val;
      opdMap.set(k.kd_skpd, opdExisting);

      // Sumber Dana
      const sd = k.sumber_dana || "LAINNYA";
      const sdExisting = sumberMap.get(sd) || {
        sumber_dana: sd,
        totalTransaksi: 0,
        totalNilai: 0,
      };
      sdExisting.totalTransaksi += 1;
      sdExisting.totalNilai += val;
      sumberMap.set(sd, sdExisting);

      // Rekening
      k.rincianRekening.forEach((r) => {
        const rekVal = Number(r.nilai) || 0;
        const rekExisting = rekMap.get(r.kd_rek6) || {
          kd_rek6: r.kd_rek6,
          nm_rek6: r.nm_rek6,
          totalNilai: 0,
          count: 0,
        };
        rekExisting.totalNilai += rekVal;
        rekExisting.count += 1;
        rekMap.set(r.kd_rek6, rekExisting);
      });
    });

    const perOpd = Array.from(opdMap.values()).sort(
      (a, b) => b.totalNilai - a.totalNilai
    );
    const perSumber = Array.from(sumberMap.values()).sort(
      (a, b) => b.totalNilai - a.totalNilai
    );
    const perRekening = Array.from(rekMap.values()).sort(
      (a, b) => b.totalNilai - a.totalNilai
    );

    const grandTotal = kasList.reduce(
      (acc, c) => acc + (Number(c.nilai) || 0),
      0
    );

    return {
      grandTotal,
      totalTransaksi: kasList.length,
      perOpd,
      perSumber,
      perRekening,
    };
  },

  // ---------------------------------------------------------------------------
  // 6. REKAPITULASI PENGELUARAN DAERAH
  // ---------------------------------------------------------------------------
  async getRekapPengeluaran(filter: {
    tahunAnggaran: number;
    startDate?: string;
    endDate?: string;
  }) {
    const where: Prisma.Trhsp2dWhereInput = {
      tahunAnggaran: filter.tahunAnggaran,
      status: "CAIR",
    };

    if (filter.startDate || filter.endDate) {
      where.tgl_cair = {};
      if (filter.startDate) {
        where.tgl_cair.gte = new Date(`${filter.startDate}T00:00:00.000Z`);
      }
      if (filter.endDate) {
        where.tgl_cair.lte = new Date(`${filter.endDate}T23:59:59.999Z`);
      }
    }

    const sp2dList = await prisma.trhsp2d.findMany({
      where,
      select: {
        id: true,
        jenis_sp2d: true,
        kd_skpd: true,
        nm_skpd: true,
        nilai: true,
        nilai_potongan: true,
        nilai_bersih: true,
      },
    });

    // 1. Rekap Per Jenis SP2D
    const jenisMap = new Map<
      string,
      {
        jenis_sp2d: string;
        totalSp2d: number;
        totalBruto: number;
        totalPotongan: number;
        totalNetto: number;
      }
    >();

    // 2. Rekap Per OPD
    const opdMap = new Map<
      string,
      {
        kd_skpd: string;
        nm_skpd: string;
        totalSp2d: number;
        totalBruto: number;
        totalPotongan: number;
        totalNetto: number;
      }
    >();

    sp2dList.forEach((s) => {
      const bruto = Number(s.nilai) || 0;
      const pot = Number(s.nilai_potongan) || 0;
      const netto = Number(s.nilai_bersih) || 0;

      // Jenis
      const jExisting = jenisMap.get(s.jenis_sp2d) || {
        jenis_sp2d: s.jenis_sp2d,
        totalSp2d: 0,
        totalBruto: 0,
        totalPotongan: 0,
        totalNetto: 0,
      };
      jExisting.totalSp2d += 1;
      jExisting.totalBruto += bruto;
      jExisting.totalPotongan += pot;
      jExisting.totalNetto += netto;
      jenisMap.set(s.jenis_sp2d, jExisting);

      // OPD
      const opdExisting = opdMap.get(s.kd_skpd) || {
        kd_skpd: s.kd_skpd,
        nm_skpd: s.nm_skpd,
        totalSp2d: 0,
        totalBruto: 0,
        totalPotongan: 0,
        totalNetto: 0,
      };
      opdExisting.totalSp2d += 1;
      opdExisting.totalBruto += bruto;
      opdExisting.totalPotongan += pot;
      opdExisting.totalNetto += netto;
      opdMap.set(s.kd_skpd, opdExisting);
    });

    const perJenis = Array.from(jenisMap.values()).sort(
      (a, b) => b.totalNetto - a.totalNetto
    );
    const perOpd = Array.from(opdMap.values()).sort(
      (a, b) => b.totalNetto - a.totalNetto
    );

    const summary = {
      totalSp2d: sp2dList.length,
      totalBruto: sp2dList.reduce((acc, c) => acc + (Number(c.nilai) || 0), 0),
      totalPotongan: sp2dList.reduce(
        (acc, c) => acc + (Number(c.nilai_potongan) || 0),
        0
      ),
      totalNetto: sp2dList.reduce(
        (acc, c) => acc + (Number(c.nilai_bersih) || 0),
        0
      ),
    };

    return {
      summary,
      perJenis,
      perOpd,
    };
  },

  // ---------------------------------------------------------------------------
  // 7. REFERENSI PENERIMAAN KAS DAERAH
  // ---------------------------------------------------------------------------
  async getReferensi(tahunAnggaran?: number | null) {
    const [opdList, rekeningPendapatan] = await Promise.all([
      prisma.opd.findMany({
        where: buildActiveOpdWhere(tahunAnggaran),
        select: {
          id: true,
          kd_skpd: true,
          nm_skpd: true,
          unitKerjas: {
            where: { isActive: true },
            select: {
              id: true,
              kd_unit: true,
              nm_unit: true,
            },
          },
        },
        orderBy: { kd_skpd: "asc" },
      }),
      prisma.msRek6.findMany({
        where: {
          OR: [
            { kd_rek6: { startsWith: "4" } }, // Akun 4: Pendapatan Daerah
            { kd_rek6: { startsWith: "6" } }, // Akun 6: Penerimaan Pembiayaan
          ],
        },
        select: {
          kd_rek6: true,
          nm_rek6: true,
        },
        orderBy: { kd_rek6: "asc" },
        take: 200,
      }),
    ]);

    // Default Bank Kas Daerah
    const bankKasda = [
      { nama: "PT. Bank Sumut", rekening: "100.01.04.00001-9", cabang: "Cabang Utama Sipirok" },
      { nama: "PT. Bank Mandiri (Persero) Tbk", rekening: "106-00-1234567-8", cabang: "KCP Padang Sidempuan" },
      { nama: "PT. Bank Rakyat Indonesia (Persero) Tbk", rekening: "0134-01-000001-30-1", cabang: "Cabang Sipirok" },
    ];

    const sumberDanaList = [
      { kode: "PAD", nama: "Pendapatan Asli Daerah (PAD)" },
      { kode: "TRANSFER", nama: "Pendapatan Transfer / Dana Bagi Hasil" },
      { kode: "DAU", nama: "Dana Alokasi Umum (DAU)" },
      { kode: "DAK", nama: "Dana Alokasi Khusus (DAK)" },
      { kode: "BAGI_HASIL", nama: "Bagi Hasil Pajak Provinsi & Daerah" },
      { kode: "LAIN_PAD_SAH", nama: "Lain-lain Pendapatan Daerah yang Sah" },
    ];

    return {
      opdList,
      rekeningPendapatan,
      bankKasda,
      sumberDanaList,
    };
  },
};
