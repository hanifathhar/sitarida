import { prisma } from "@/lib/prisma";
import { SessionPayload } from "@/lib/session";
import { Prisma } from "@prisma/client";
import { bendaharaPengeluaranService } from "./bendahara-pengeluaran.service";

export function isPengajuanAuthorized(session: SessionPayload): boolean {
  if (session.roleKode === "0" || session.roleKode === "SUPERADMIN") return true;

  // PPTK (kode 9 atau nama mengandung PPTK)
  if (
    session.roleKode === "9" ||
    session.roleKode?.toLowerCase() === "pptk" ||
    session.roleNama?.toLowerCase().includes("pptk")
  ) {
    return true;
  }

  // PA / KPA (kode 7 atau nama mengandung PA / KPA)
  if (
    session.roleKode === "7" ||
    session.roleKode?.toLowerCase() === "pa" ||
    session.roleKode?.toLowerCase() === "kpa" ||
    session.roleNama?.toLowerCase().includes("pa") ||
    session.roleNama?.toLowerCase().includes("kpa")
  ) {
    return true;
  }

  const perms = session.permissions || [];
  if (
    perms.includes("menu:penatausahaan:pengajuan-kuitansi") ||
    perms.includes("menu:penatausahaan:pengajuan-upload-transfer") ||
    perms.includes("kuitansi:read") ||
    perms.includes("kuitansi:write")
  ) {
    return true;
  }

  return false;
}

export function isPaKpa(session: SessionPayload): boolean {
  if (session.roleKode === "0" || session.roleKode === "SUPERADMIN") return true;
  return (
    session.roleKode === "7" ||
    session.roleKode?.toLowerCase() === "pa" ||
    session.roleKode?.toLowerCase() === "kpa" ||
    session.roleNama?.toLowerCase().includes("pa") ||
    session.roleNama?.toLowerCase().includes("kpa")
  );
}

export function isPptk(session: SessionPayload): boolean {
  return (
    session.roleKode === "9" ||
    session.roleKode?.toLowerCase() === "pptk" ||
    session.roleNama?.toLowerCase().includes("pptk")
  );
}

export function getPengadaanJenisByRekening(
  kd_rek6: string
): "PERSEDIAAN" | "MODAL" | null {
  const kode = (kd_rek6 || "").trim();
  if (
    kode.startsWith("5.1.02.01") ||
    kode.startsWith("5.1.02.05") ||
    kode.startsWith("5.1.02.06")
  ) {
    return "PERSEDIAAN";
  }
  if (kode.startsWith("5.2")) {
    return "MODAL";
  }
  return null;
}

export function getKwitansiNumberCategory(params: {
  jns_beban?: string | null;
  kd_rek6?: string | null;
}): "MULTI" | "PENGADAAN" | "JASA" {
  if (String(params.jns_beban || "").trim().toUpperCase() === "MULTI") {
    return "MULTI";
  }
  if (getPengadaanJenisByRekening(params.kd_rek6 || "") !== null) {
    return "PENGADAAN";
  }
  return "JASA";
}

function getPengadaanTablesByJenis(jenis: "PERSEDIAAN" | "MODAL") {
  if (jenis === "PERSEDIAAN") {
    return { headerTable: "trhpenerimaan_brg", detailTable: "trdpenerimaan_brg" };
  }
  return { headerTable: "trhpengadaan_modal", detailTable: "trdpengadaan_brg" };
}

export interface KwitansiPenerimaInput {
  no_bukti?: string | null;
  nm_penerima: string;
  alamat_penerima?: string | null;
  npwp_penerima?: string | null;
  nm_bank_penerima: string;
  no_rek_penerima: string;
  an_rekening?: string | null;
  nilai: number;
  uraian?: string | null;
  cair?: number;
  keterangan?: string | null;
}

export interface KwitansiPotonganInput {
  no_bukti?: string | null;
  kd_rek6?: string | null;
  nm_rek6?: string | null;
  id_billing?: string | null;
  ntpn?: string | null;
  nilai: number;
  keterangan?: string | null;
}

export interface CreateKwitansiInput {
  nomor?: string;
  no_bukti?: string | null;
  tanggal: string | Date;
  tahunAnggaran: number;
  opdId: string;
  unitKerjaId?: string | null;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  kd_program?: string | null;
  nm_program?: string | null;
  kd_kegiatan?: string | null;
  nm_kegiatan?: string | null;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  kd_sumdan?: string | null;
  nm_sumdan?: string | null;
  jns_beban: string; // UP, GU, TU, LS
  uraian: string;
  nilai: number;
  cair?: number;
  penerima: KwitansiPenerimaInput[];
  potongan?: KwitansiPotonganInput[];
  pptkUserId?: string | null;
  pptkNama?: string | null;
  pptkNip?: string | null;
  paKpaUserId?: string | null;
  paKpaNama?: string | null;
  paKpaNip?: string | null;
  bendaharaUserId?: string | null;
  bendaharaNama?: string | null;
  bendaharaNip?: string | null;
  catatan?: string | null;
}

function sanitizeOptionalUserId(id?: string | null): string | null {
  if (
    !id ||
    id === "kepala-opd" ||
    id.startsWith("rka-") ||
    id.startsWith("custom-")
  ) {
    return null;
  }
  return id;
}

export const pengajuanService = {
  /**
   * Mengambil daftar kuitansi sesuai role & filter
   */
  async getKwitansiList(
    session: SessionPayload,
    params: {
      tahunAnggaran?: number;
      opdId?: string;
      unitKerjaId?: string;
      status?: string;
      jns_beban?: string;
      search?: string;
      tglMulai?: string;
      tglSelesai?: string;
      page?: number;
      limit?: number;
    }
  ) {
    const page = params.page || 1;
    const limit = params.limit || 15;
    const skip = (page - 1) * limit;

    const where: Prisma.TblKwitansiWhereInput = {};

    if (params.tahunAnggaran) {
      where.tahunAnggaran = params.tahunAnggaran;
    }

    // Role-based OPD restriction
    if (session.roleKode !== "0" && session.roleKode !== "SUPERADMIN") {
      if (session.opdId) {
        where.opdId = session.opdId;
      }
    } else if (params.opdId) {
      where.opdId = params.opdId;
    }

    if (params.unitKerjaId && params.unitKerjaId !== "ALL") {
      where.unitKerjaId = params.unitKerjaId;
    }

    // Role-based PPTK filtering:
    // Jika user PPTK, batasi pada kuitansi miliknya atau yang ditugaskan ke dia
    if (isPptk(session) && !isPaKpa(session)) {
      where.OR = [
        { pptkUserId: session.userId },
        // Atau jika pptkUserId null tapi dibuat di OPD-nya
        { AND: [{ pptkUserId: null }, { opdId: session.opdId || undefined }] }
      ];
    }

    if (params.status && params.status !== "SEMUA") {
      where.status = params.status;
    }

    if (params.jns_beban === "MULTI") {
      where.jns_beban = "MULTI";
    } else if (params.jns_beban && params.jns_beban !== "SEMUA") {
      where.jns_beban = params.jns_beban;
    } else {
      where.jns_beban = { not: "MULTI" };
    }

    if (params.tglMulai || params.tglSelesai) {
      where.tanggal = {};
      if (params.tglMulai) {
        where.tanggal.gte = new Date(params.tglMulai);
      }
      if (params.tglSelesai) {
        const endDate = new Date(params.tglSelesai);
        endDate.setHours(23, 59, 59, 999);
        where.tanggal.lte = endDate;
      }
    }

    if (params.search) {
      const q = params.search.trim();
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
        {
          OR: [
            { nomor: { contains: q, mode: "insensitive" } },
            { uraian: { contains: q, mode: "insensitive" } },
            { nm_sub_kegiatan: { contains: q, mode: "insensitive" } },
            { nm_rek6: { contains: q, mode: "insensitive" } },
            {
              penerimaList: {
                some: { nm_penerima: { contains: q, mode: "insensitive" } },
              },
            },
          ],
        },
      ];
    }

    const [total, data] = await Promise.all([
      prisma.tblKwitansi.count({ where }),
      prisma.tblKwitansi.findMany({
        where,
        include: {
          penerimaList: true,
          potonganList: true,
          opd: { select: { id: true, kd_skpd: true, nm_skpd: true } },
          unitKerja: { select: { id: true, kd_unit: true, nm_unit: true } },
        },
        orderBy: [{ tanggal: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
    ]);

    // Jalankan sinkronisasi CMS_WEB secara non-blocking agar daftar kuitansi tampil instan
    void bendaharaPengeluaranService
      .pullCmsWebStatusToLocal(data)
      .catch((err) => {
        console.warn("Gagal sinkronisasi real-time CMS_WEB pada daftar kuitansi:", err);
      });

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  /**
   * Detail kuitansi
   */
  async getKwitansiById(id: string) {
    const kwitansi = await prisma.tblKwitansi.findUnique({
      where: { id },
      include: {
        penerimaList: true,
        potonganList: true,
        opd: { select: { id: true, kd_skpd: true, nm_skpd: true, alamat: true, kepalaNama: true, kepalaNip: true } },
        unitKerja: { select: { id: true, kd_unit: true, nm_unit: true } },
        pptk: { select: { id: true, namaLengkap: true, nip: true, jabatan: true } },
        paKpa: { select: { id: true, namaLengkap: true, nip: true, jabatan: true } },
      },
    });

    if (kwitansi) {
      const nbRows = await prisma.$queryRawUnsafe<Array<{ no_bukti: string | null }>>(
        `SELECT no_bukti FROM tbl_kwitansi WHERE id = $1 LIMIT 1`,
        id
      );
      (kwitansi as any).no_bukti = nbRows[0]?.no_bukti || null;
      try {
        await bendaharaPengeluaranService.pullCmsWebStatusToLocal([kwitansi]);
      } catch (err) {
        console.warn("Gagal sinkronisasi real-time CMS_WEB pada detail kuitansi:", err);
      }
    }

    return kwitansi;
  },

  /**
   * Generate nomor kuitansi otomatis
   * Spesifikasi:
   * - Belanja Persediaan & Modal: [no_urut]/[kd_unit]/PENGADAAN/[tahun]
   * - Belanja Non Persediaan/Modal: [no_urut]/[kd_unit]/JASA/[tahun]
   * - Transaksi MULTI: [no_urut]/[kd_unit]/MULTI/[tahun]
   */
  async getNextKwitansiNumber(
    tahunAnggaran: number,
    kd_unit?: string | null,
    kd_skpd?: string | null,
    db: Prisma.TransactionClient | typeof prisma = prisma,
    options?: {
      jns_beban?: string | null;
      kd_rek6?: string | null;
    }
  ): Promise<string> {
    let kodeUnit = (kd_unit || kd_skpd || "").trim();

    if (!kodeUnit && kd_skpd) {
      kodeUnit = kd_skpd.trim();
    }
    if (!kodeUnit) {
      kodeUnit = "0.00.0.00.0.00.00.00";
    }

    const kategori = getKwitansiNumberCategory({
      jns_beban: options?.jns_beban,
      kd_rek6: options?.kd_rek6,
    });

    const rows = await db.tblKwitansi.findMany({
      where: {
        tahunAnggaran,
        ...(kd_unit
          ? { kd_unit }
          : kd_skpd
            ? { kd_skpd }
            : {}),
        nomor: { contains: `/${kategori}/` },
      },
      select: { nomor: true },
    });

    let maxSeq = rows.length;
    for (const r of rows) {
      const parts = r.nomor.split("/");
      // Format baru: [no_urut]/[kd_unit]/[PENGADAAN|JASA|MULTI]/[tahun]
      if (parts.length >= 2 && /^\d+$/.test(parts[0])) {
        const num = parseInt(parts[0], 10);
        if (!isNaN(num) && num > maxSeq) {
          maxSeq = num;
        }
      } else if (parts.length >= 3 && /^\d+$/.test(parts[2])) {
        // Format lama: KWIT/[kode]/[no_urut]/[tahun]
        const num = parseInt(parts[2], 10);
        if (!isNaN(num) && num > maxSeq) {
          maxSeq = num;
        }
      }
    }

    let seq = maxSeq + 1;
    let candidate = `${String(seq).padStart(6, "0")}/${kodeUnit}/${kategori}/${tahunAnggaran}`;

    // Pastikan tidak bentrok dengan nomor yang sudah ada di database
    while (await db.tblKwitansi.findUnique({ where: { nomor: candidate }, select: { id: true } })) {
      seq++;
      candidate = `${String(seq).padStart(6, "0")}/${kodeUnit}/${kategori}/${tahunAnggaran}`;
    }

    return candidate;
  },

  /**
   * Buat kuitansi baru (dengan proteksi konkurensi / anti-bentrok nomor)
   */
  async createKwitansi(session: SessionPayload, input: CreateKwitansiInput) {
    // Validasi hak akses
    if (!isPengajuanAuthorized(session)) {
      throw new Error("Anda tidak memiliki hak akses untuk membuat pengajuan kuitansi.");
    }

    // Resolusi data OPD & Unit Kerja jika belum lengkap di payload
    let kd_skpd = input.kd_skpd;
    let nm_skpd = input.nm_skpd;
    let kd_unit = input.kd_unit;
    let nm_unit = input.nm_unit;

    if (!kd_skpd || !nm_skpd) {
      const opd = await prisma.opd.findUnique({
        where: { id: input.opdId },
        select: { kd_skpd: true, nm_skpd: true },
      });
      if (opd) {
        kd_skpd = opd.kd_skpd;
        nm_skpd = opd.nm_skpd;
      }
    }

    if (input.unitKerjaId && (!kd_unit || !nm_unit)) {
      const unit = await prisma.unitKerja.findUnique({
        where: { id: input.unitKerjaId },
        select: { kd_unit: true, nm_unit: true },
      });
      if (unit) {
        kd_unit = unit.kd_unit;
        nm_unit = unit.nm_unit;
      }
    }

    if (!kd_unit && input.opdId) {
      const defaultUnit = await prisma.unitKerja.findFirst({
        where: { opdId: input.opdId, isActive: true },
        orderBy: { kd_unit: "asc" },
        select: { kd_unit: true, nm_unit: true },
      });
      if (defaultUnit) {
        kd_unit = defaultUnit.kd_unit;
        nm_unit = nm_unit || defaultUnit.nm_unit;
      }
    }

    if (!kd_skpd || !nm_skpd) {
      throw new Error("Data Perangkat Daerah (SKPD) tidak valid atau tidak ditemukan.");
    }

    // Hitung total potongan dan nilai bersih
    const jenisPengadaan = getPengadaanJenisByRekening(input.kd_rek6);
    let selectedNoBukti: string | null = null;
    let nilaiBruto = Number(input.nilai || 0);

    if (jenisPengadaan) {
      selectedNoBukti = input.no_bukti?.trim() || null;
      if (!selectedNoBukti) {
        throw new Error(
          `Untuk belanja ${jenisPengadaan === "PERSEDIAAN" ? "Persediaan" : "Modal"}, wajib memilih Nomor Pengadaan (no_bukti) yang berstatus diterima.`
        );
      }
      const { headerTable, detailTable } = getPengadaanTablesByJenis(jenisPengadaan);
      const pengadaanRows = await prisma.$queryRawUnsafe<
        Array<{ id: string; terima: number; bayar: number; total_nilai: unknown }>
      >(
        `SELECT h.id, COALESCE(h.terima, 0) AS terima, COALESCE(h.bayar, 0) AS bayar,
                COALESCE(SUM(d.total), 0) AS total_nilai
         FROM ${headerTable} h
         LEFT JOIN ${detailTable} d ON d."headerId" = h.id
         WHERE h.no_bukti = $1
           AND h."tahunAnggaran" = $2
           AND h.kd_skpd = $3
         GROUP BY h.id
         LIMIT 1`,
        selectedNoBukti,
        input.tahunAnggaran,
        kd_skpd
      );
      const pg = pengadaanRows[0];
      if (!pg) {
        throw new Error(`Nomor Pengadaan "${selectedNoBukti}" tidak ditemukan.`);
      }
      if (Number(pg.terima || 0) !== 1) {
        throw new Error(
          `Nomor Pengadaan "${selectedNoBukti}" belum berstatus diterima (terima = 1).`
        );
      }
      if (Number(pg.bayar || 0) === 1) {
        throw new Error(
          `Nomor Pengadaan "${selectedNoBukti}" sudah dibayar / digunakan pada kuitansi lain.`
        );
      }
      nilaiBruto = Number(pg.total_nilai || 0);
      if (nilaiBruto <= 0) {
        throw new Error(`Total nilai pengadaan "${selectedNoBukti}" tidak valid.`);
      }
    }

    const potonganItems = input.potongan || [];
    const totalPotongan = potonganItems.reduce(
      (acc, p) => acc + Number(p.nilai || 0),
      0
    );
    const nilaiBersih = nilaiBruto - totalPotongan;

    // Tentukan PPTK: prioritaskan pilihan dari form, jika kosong gunakan penugasan RKA (Trskpd) atau session
    let pptkUserId: string | null = sanitizeOptionalUserId(input.pptkUserId) || session.userId;
    let pptkNama: string | null = input.pptkNama || session.namaLengkap;
    let pptkNip: string | null = input.pptkNip || (session as any).nip || null;

    if (!input.pptkNama) {
      const trskpd = await prisma.trskpd.findFirst({
        where: {
          tahunAnggaran: input.tahunAnggaran,
          kd_skpd,
          kd_sub_kegiatan: input.kd_sub_kegiatan,
        },
        select: { pptkUserId: true, pptkNama: true, pptkNip: true },
      });

      if (trskpd?.pptkUserId && isPaKpa(session)) {
        pptkUserId = trskpd.pptkUserId;
        pptkNama = trskpd.pptkNama || pptkNama;
        pptkNip = trskpd.pptkNip || pptkNip;
      } else if (trskpd?.pptkNama && isPaKpa(session)) {
        pptkNama = trskpd.pptkNama;
        pptkNip = trskpd.pptkNip || pptkNip;
      }
    }

    const targetKodeUnit = kd_unit || kd_skpd;
    const kategoriNomor = getKwitansiNumberCategory({
      jns_beban: input.jns_beban,
      kd_rek6: input.kd_rek6,
    });
    const lockKey = `kwitansi_num_${input.tahunAnggaran}_${targetKodeUnit}_${kategoriNomor}`;
    const maxRetries = 5;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const created = await prisma.$transaction(async (tx) => {
          // Kunci transaksi per tahun, unit & kategori di level PostgreSQL agar request bersamaan mengantre secara berurutan
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`;

          let nomor = input.nomor?.trim() || "";

          if (nomor) {
            const existing = await tx.tblKwitansi.findUnique({
              where: { nomor },
              select: { id: true },
            });
            // Jika nomor preview dari form sudah terpakai oleh user lain yang menyimpan bersamaan,
            // otomatis ambil nomor urut berikutnya agar transaksi tidak gagal/bentrok
            if (existing) {
              nomor = await this.getNextKwitansiNumber(
                input.tahunAnggaran,
                targetKodeUnit,
                kd_skpd,
                tx,
                { jns_beban: input.jns_beban, kd_rek6: input.kd_rek6 }
              );
            }
          } else {
            nomor = await this.getNextKwitansiNumber(
              input.tahunAnggaran,
              targetKodeUnit,
              kd_skpd,
              tx,
              { jns_beban: input.jns_beban, kd_rek6: input.kd_rek6 }
            );
          }

          const firstNoBukti =
            input.penerima[0]?.no_bukti?.trim() || `${nomor}-1`;

          const kdSumdan = input.kd_sumdan?.trim() || null;
          let nmSumdan = input.nm_sumdan?.trim() || null;
          if (kdSumdan && !nmSumdan) {
            const sd = await tx.sumberDana.findUnique({
              where: { kd_sumdan: kdSumdan },
              select: { nm_sumdan: true },
            });
            nmSumdan = sd?.nm_sumdan || kdSumdan;
          }

          const createdKwitansi = await tx.tblKwitansi.create({
            data: {
              nomor,
              tanggal: new Date(input.tanggal),
              tahunAnggaran: input.tahunAnggaran,
              opdId: input.opdId,
              unitKerjaId: input.unitKerjaId || null,
              kd_skpd,
              nm_skpd,
              kd_unit: kd_unit || null,
              nm_unit: nm_unit || null,
              kd_program: input.kd_program || null,
              nm_program: input.nm_program || null,
              kd_kegiatan: input.kd_kegiatan || null,
              nm_kegiatan: input.nm_kegiatan || null,
              kd_sub_kegiatan: input.kd_sub_kegiatan,
              nm_sub_kegiatan: input.nm_sub_kegiatan,
              kd_rek6: input.kd_rek6,
              nm_rek6: input.nm_rek6,
              kd_sumdan: kdSumdan,
              nm_sumdan: nmSumdan,
              jns_beban: input.jns_beban,
              uraian: input.uraian,
              nilai: new Prisma.Decimal(nilaiBruto),
              nilai_potongan: new Prisma.Decimal(totalPotongan),
              nilai_bersih: new Prisma.Decimal(nilaiBersih),
              pptkUserId,
              pptkNama,
              pptkNip,
              paKpaUserId: sanitizeOptionalUserId(input.paKpaUserId),
              paKpaNama: input.paKpaNama || null,
              paKpaNip: input.paKpaNip || null,
              bendaharaUserId: sanitizeOptionalUserId(input.bendaharaUserId),
              bendaharaNama: input.bendaharaNama || null,
              bendaharaNip: input.bendaharaNip || null,
              cair: input.cair !== undefined ? Number(input.cair) : 0,
              status: "DRAFT",
              catatan: input.catatan || null,
              penerimaList: {
                create: input.penerima.map((p) => ({
                  nm_penerima: p.nm_penerima,
                  alamat_penerima: p.alamat_penerima || null,
                  npwp_penerima: p.npwp_penerima || null,
                  nm_bank_penerima: p.nm_bank_penerima,
                  no_rek_penerima: p.no_rek_penerima,
                  an_rekening: p.an_rekening || p.nm_penerima,
                  nilai: new Prisma.Decimal(Number(p.nilai || 0)),
                  uraian: p.uraian || null,
                  cair: p.cair !== undefined ? Number(p.cair) : 0,
                  keterangan: p.keterangan || null,
                })),
              },
              potonganList: {
                create: potonganItems.map((pt) => ({
                  kd_rek6: pt.kd_rek6 || null,
                  nm_rek6: pt.nm_rek6 || null,
                  id_billing: pt.id_billing || null,
                  ntpn: pt.ntpn || null,
                  nilai: new Prisma.Decimal(Number(pt.nilai || 0)),
                  keterangan: pt.keterangan || null,
                })),
              },
            },
            include: {
              penerimaList: true,
              potonganList: true,
            },
          });

          // Isi kolom no_bukti pada tbl_kwitansi_penerima dan tbl_kwitansi_potongan
          for (let idx = 0; idx < createdKwitansi.penerimaList.length; idx++) {
            const pRow = createdKwitansi.penerimaList[idx];
            const noBuktiVal = input.penerima[idx]?.no_bukti?.trim() || `${nomor}-${idx + 1}`;
            await tx.$executeRaw`
              UPDATE tbl_kwitansi_penerima SET no_bukti = ${noBuktiVal} WHERE id = ${pRow.id}
            `;
            (pRow as any).no_bukti = noBuktiVal;
          }

          if (createdKwitansi.potonganList.length > 0) {
            await tx.$executeRaw`
              UPDATE tbl_kwitansi_potongan SET no_bukti = ${firstNoBukti} WHERE "kwitansiId" = ${createdKwitansi.id}
            `;
            for (const potRow of createdKwitansi.potonganList) {
              (potRow as any).no_bukti = firstNoBukti;
            }
          }

          if (selectedNoBukti && jenisPengadaan) {
            const { headerTable } = getPengadaanTablesByJenis(jenisPengadaan);
            await tx.$executeRawUnsafe(
              `UPDATE tbl_kwitansi SET no_bukti = $1 WHERE id = $2`,
              selectedNoBukti,
              createdKwitansi.id
            );
            await tx.$executeRawUnsafe(
              `UPDATE ${headerTable}
               SET bayar = 1, "updatedAt" = NOW()
               WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
              selectedNoBukti,
              input.tahunAnggaran
            );
            (createdKwitansi as any).no_bukti = selectedNoBukti;
          }

          return createdKwitansi;
        });

        return created;
      } catch (err: any) {
        // Jika masih terjadi race condition unique constraint (P2002) pada field nomor, ulangi percobaan
        if (err?.code === "P2002" && attempt < maxRetries) {
          continue;
        }
        throw err;
      }
    }

    throw new Error("Gagal menghasilkan nomor kuitansi unik setelah beberapa percobaan. Silakan coba lagi.");
  },

  /**
   * Update kuitansi (hanya jika DRAFT atau DITOLAK)
   */
  async updateKwitansi(
    id: string,
    session: SessionPayload,
    input: Partial<CreateKwitansiInput>
  ) {
    const existing = await prisma.tblKwitansi.findUnique({
      where: { id },
      include: { penerimaList: true, potonganList: true },
    });

    if (!existing) {
      throw new Error("Kuitansi tidak ditemukan.");
    }

    if (existing.status !== "DRAFT" && existing.status !== "DITOLAK") {
      throw new Error(`Kuitansi dengan status ${existing.status} tidak dapat diedit.`);
    }

    // Role check: jika PPTK, pastikan pemiliknya
    if (isPptk(session) && !isPaKpa(session)) {
      if (existing.pptkUserId && existing.pptkUserId !== session.userId) {
        throw new Error("Anda hanya dapat mengedit kuitansi yang Anda buat.");
      }
    }

    const oldNbRows = await prisma.$queryRawUnsafe<Array<{ no_bukti: string | null }>>(
      `SELECT no_bukti FROM tbl_kwitansi WHERE id = $1 LIMIT 1`,
      id
    );
    const oldNoBukti = oldNbRows[0]?.no_bukti?.trim() || null;

    const targetKdRek6 = input.kd_rek6 !== undefined ? input.kd_rek6 : existing.kd_rek6;
    const jenisPengadaan = getPengadaanJenisByRekening(targetKdRek6);
    let selectedNoBukti: string | null = null;
    let nilaiBruto = input.nilai !== undefined ? Number(input.nilai) : Number(existing.nilai);

    if (jenisPengadaan) {
      selectedNoBukti =
        (input.no_bukti !== undefined ? input.no_bukti : oldNoBukti)?.trim() || null;
      if (!selectedNoBukti) {
        throw new Error(
          `Untuk belanja ${jenisPengadaan === "PERSEDIAAN" ? "Persediaan" : "Modal"}, wajib memilih Nomor Pengadaan (no_bukti) yang berstatus diterima.`
        );
      }
      const { headerTable, detailTable } = getPengadaanTablesByJenis(jenisPengadaan);
      const pengadaanRows = await prisma.$queryRawUnsafe<
        Array<{ id: string; terima: number; bayar: number; total_nilai: unknown }>
      >(
        `SELECT h.id, COALESCE(h.terima, 0) AS terima, COALESCE(h.bayar, 0) AS bayar,
                COALESCE(SUM(d.total), 0) AS total_nilai
         FROM ${headerTable} h
         LEFT JOIN ${detailTable} d ON d."headerId" = h.id
         WHERE h.no_bukti = $1
           AND h."tahunAnggaran" = $2
           AND h.kd_skpd = $3
         GROUP BY h.id
         LIMIT 1`,
        selectedNoBukti,
        existing.tahunAnggaran,
        existing.kd_skpd
      );
      const pg = pengadaanRows[0];
      if (!pg) {
        throw new Error(`Nomor Pengadaan "${selectedNoBukti}" tidak ditemukan.`);
      }
      if (Number(pg.terima || 0) !== 1) {
        throw new Error(
          `Nomor Pengadaan "${selectedNoBukti}" belum berstatus diterima (terima = 1).`
        );
      }
      if (Number(pg.bayar || 0) === 1 && selectedNoBukti !== oldNoBukti) {
        throw new Error(
          `Nomor Pengadaan "${selectedNoBukti}" sudah dibayar / digunakan pada kuitansi lain.`
        );
      }
      nilaiBruto = Number(pg.total_nilai || 0);
      if (nilaiBruto <= 0) {
        throw new Error(`Total nilai pengadaan "${selectedNoBukti}" tidak valid.`);
      }
    }

    const potonganItems = input.potongan !== undefined ? input.potongan : existing.potonganList;
    const totalPotongan = potonganItems.reduce(
      (acc, p: any) => acc + Number(p.nilai || 0),
      0
    );
    const nilaiBersih = nilaiBruto - totalPotongan;

    // Gunakan transaction untuk update data pokok dan relasi penerima/potongan
    return prisma.$transaction(async (tx) => {
      const nomorInduk = input.nomor?.trim() || existing.nomor;
      const firstNoBukti =
        input.penerima?.[0]?.no_bukti?.trim() ||
        (existing.penerimaList?.[0] as any)?.no_bukti ||
        `${nomorInduk}-1`;

      // Hapus penerima dan potongan lama jika ada input baru
      if (input.penerima) {
        await tx.tblKwitansiPenerima.deleteMany({ where: { kwitansiId: id } });
        for (let idx = 0; idx < input.penerima.length; idx++) {
          const p = input.penerima[idx];
          const noBuktiVal = p.no_bukti?.trim() || `${nomorInduk}-${idx + 1}`;
          const createdP = await tx.tblKwitansiPenerima.create({
            data: {
              kwitansiId: id,
              nm_penerima: p.nm_penerima,
              alamat_penerima: p.alamat_penerima || null,
              npwp_penerima: p.npwp_penerima || null,
              nm_bank_penerima: p.nm_bank_penerima,
              no_rek_penerima: p.no_rek_penerima,
              an_rekening: p.an_rekening || p.nm_penerima,
              nilai: new Prisma.Decimal(Number(p.nilai || 0)),
              uraian: p.uraian || null,
              cair: p.cair !== undefined ? Number(p.cair) : 0,
              keterangan: p.keterangan || null,
            },
          });
          await tx.$executeRaw`
            UPDATE tbl_kwitansi_penerima SET no_bukti = ${noBuktiVal} WHERE id = ${createdP.id}
          `;
        }
      }

      if (input.potongan) {
        await tx.tblKwitansiPotongan.deleteMany({ where: { kwitansiId: id } });
        await tx.tblKwitansiPotongan.createMany({
          data: input.potongan.map((pt) => ({
            kwitansiId: id,
            kd_rek6: pt.kd_rek6 || null,
            nm_rek6: pt.nm_rek6 || null,
            id_billing: pt.id_billing || null,
            ntpn: pt.ntpn || null,
            nilai: new Prisma.Decimal(Number(pt.nilai || 0)),
            keterangan: pt.keterangan || null,
          })),
        });
        await tx.$executeRaw`
          UPDATE tbl_kwitansi_potongan SET no_bukti = ${firstNoBukti} WHERE "kwitansiId" = ${id}
        `;
      }

      let kdSumdanUpdate: string | null | undefined = undefined;
      let nmSumdanUpdate: string | null | undefined = undefined;
      if (input.kd_sumdan !== undefined) {
        kdSumdanUpdate = input.kd_sumdan?.trim() || null;
        if (kdSumdanUpdate) {
          nmSumdanUpdate = input.nm_sumdan?.trim() || null;
          if (!nmSumdanUpdate) {
            const sd = await tx.sumberDana.findUnique({
              where: { kd_sumdan: kdSumdanUpdate },
              select: { nm_sumdan: true },
            });
            nmSumdanUpdate = sd?.nm_sumdan || kdSumdanUpdate;
          }
        } else {
          nmSumdanUpdate = null;
        }
      }

      const updated = await tx.tblKwitansi.update({
        where: { id },
        data: {
          tanggal: input.tanggal ? new Date(input.tanggal) : undefined,
          uraian: input.uraian !== undefined ? input.uraian : undefined,
          jns_beban: input.jns_beban !== undefined ? input.jns_beban : undefined,
          kd_sub_kegiatan: input.kd_sub_kegiatan !== undefined ? input.kd_sub_kegiatan : undefined,
          nm_sub_kegiatan: input.nm_sub_kegiatan !== undefined ? input.nm_sub_kegiatan : undefined,
          kd_rek6: input.kd_rek6 !== undefined ? input.kd_rek6 : undefined,
          nm_rek6: input.nm_rek6 !== undefined ? input.nm_rek6 : undefined,
          kd_sumdan: kdSumdanUpdate,
          nm_sumdan: nmSumdanUpdate,
          nilai: new Prisma.Decimal(nilaiBruto),
          nilai_potongan: new Prisma.Decimal(totalPotongan),
          nilai_bersih: new Prisma.Decimal(nilaiBersih),
          pptkUserId: input.pptkUserId !== undefined ? sanitizeOptionalUserId(input.pptkUserId) : undefined,
          pptkNama: input.pptkNama !== undefined ? input.pptkNama : undefined,
          pptkNip: input.pptkNip !== undefined ? input.pptkNip : undefined,
          paKpaUserId: input.paKpaUserId !== undefined ? sanitizeOptionalUserId(input.paKpaUserId) : undefined,
          paKpaNama: input.paKpaNama !== undefined ? input.paKpaNama : undefined,
          paKpaNip: input.paKpaNip !== undefined ? input.paKpaNip : undefined,
          bendaharaUserId: input.bendaharaUserId !== undefined ? sanitizeOptionalUserId(input.bendaharaUserId) : undefined,
          bendaharaNama: input.bendaharaNama !== undefined ? input.bendaharaNama : undefined,
          bendaharaNip: input.bendaharaNip !== undefined ? input.bendaharaNip : undefined,
          cair: input.cair !== undefined ? Number(input.cair) : undefined,
          catatan: input.catatan !== undefined ? input.catatan : undefined,
          status: "DRAFT", // reset ke DRAFT jika sebelumnya DITOLAK
        },
        include: {
          penerimaList: true,
          potonganList: true,
        },
      });

      await tx.$executeRawUnsafe(
        `UPDATE tbl_kwitansi SET no_bukti = $1 WHERE id = $2`,
        selectedNoBukti,
        id
      );

      if (oldNoBukti && oldNoBukti !== selectedNoBukti) {
        const refRows = await tx.$queryRawUnsafe<Array<{ cnt: unknown }>>(
          `SELECT COUNT(*) AS cnt FROM tbl_kwitansi WHERE no_bukti = $1 AND "tahunAnggaran" = $2 AND id <> $3`,
          oldNoBukti,
          existing.tahunAnggaran,
          id
        );
        if (Number(refRows[0]?.cnt || 0) === 0) {
          await tx.$executeRawUnsafe(
            `UPDATE trhpenerimaan_brg SET bayar = 0, "updatedAt" = NOW() WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
            oldNoBukti,
            existing.tahunAnggaran
          );
          await tx.$executeRawUnsafe(
            `UPDATE trhpengadaan_modal SET bayar = 0, "updatedAt" = NOW() WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
            oldNoBukti,
            existing.tahunAnggaran
          );
        }
      }

      if (jenisPengadaan && selectedNoBukti) {
        const { headerTable } = getPengadaanTablesByJenis(jenisPengadaan);
        await tx.$executeRawUnsafe(
          `UPDATE ${headerTable} SET bayar = 1, "updatedAt" = NOW() WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
          selectedNoBukti,
          existing.tahunAnggaran
        );
      }

      (updated as any).no_bukti = selectedNoBukti;
      return updated;
    });
  },

  /**
   * Hapus kuitansi (hanya jika DRAFT atau DITOLAK)
   */
  async deleteKwitansi(id: string, session: SessionPayload) {
    const existing = await prisma.tblKwitansi.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error("Kuitansi tidak ditemukan.");
    }

    if (existing.status !== "DRAFT" && existing.status !== "DITOLAK") {
      throw new Error(`Kuitansi dengan status ${existing.status} tidak dapat dihapus.`);
    }

    if (isPptk(session) && !isPaKpa(session)) {
      if (existing.pptkUserId && existing.pptkUserId !== session.userId) {
        throw new Error("Anda hanya dapat menghapus kuitansi yang Anda buat.");
      }
    }

    const nbRows = await prisma.$queryRawUnsafe<Array<{ no_bukti: string | null }>>(
      `SELECT no_bukti FROM tbl_kwitansi WHERE id = $1 LIMIT 1`,
      id
    );
    const oldNoBukti = nbRows[0]?.no_bukti?.trim() || null;

    await prisma.$transaction(async (tx) => {
      await tx.tblKwitansi.delete({ where: { id } });
      if (oldNoBukti) {
        const refRows = await tx.$queryRawUnsafe<Array<{ cnt: unknown }>>(
          `SELECT COUNT(*) AS cnt FROM tbl_kwitansi WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
          oldNoBukti,
          existing.tahunAnggaran
        );
        if (Number(refRows[0]?.cnt || 0) === 0) {
          await tx.$executeRawUnsafe(
            `UPDATE trhpenerimaan_brg SET bayar = 0, "updatedAt" = NOW() WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
            oldNoBukti,
            existing.tahunAnggaran
          );
          await tx.$executeRawUnsafe(
            `UPDATE trhpengadaan_modal SET bayar = 0, "updatedAt" = NOW() WHERE no_bukti = $1 AND "tahunAnggaran" = $2`,
            oldNoBukti,
            existing.tahunAnggaran
          );
        }
      }
    });
    return { success: true };
  },

  /**
   * Update Status Kuitansi: DIAJUKAN, DISETUJUI, DITOLAK, DIBATALKAN
   */
  async updateStatusKwitansi(
    id: string,
    session: SessionPayload,
    statusTarget: "DIAJUKAN" | "DISETUJUI" | "DITOLAK" | "DIBATALKAN",
    catatan?: string
  ) {
    const existing = await prisma.tblKwitansi.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error("Kuitansi tidak ditemukan.");
    }

    if (statusTarget === "DIAJUKAN") {
      if (existing.status !== "DRAFT" && existing.status !== "DITOLAK") {
        throw new Error(`Kuitansi berstatus ${existing.status} tidak dapat diajukan.`);
      }

      return prisma.tblKwitansi.update({
        where: { id },
        data: {
          status: "DIAJUKAN",
          catatan: catatan || null,
        },
      });
    }

    if (statusTarget === "DISETUJUI") {
      if (!isPaKpa(session)) {
        throw new Error("Hanya Pengguna Anggaran (PA/KPA) atau Superadmin yang dapat menyetujui kuitansi.");
      }

      return prisma.tblKwitansi.update({
        where: { id },
        data: {
          status: "DISETUJUI",
          paKpaUserId: existing.paKpaUserId || session.userId,
          paKpaNama: existing.paKpaNama || session.namaLengkap,
          paKpaNip: existing.paKpaNip || (session as any).nip || null,
          tgl_persetujuan: new Date(),
          catatan: catatan || null,
        },
      });
    }

    if (statusTarget === "DITOLAK") {
      if (!isPaKpa(session)) {
        throw new Error("Hanya Pengguna Anggaran (PA/KPA) atau Superadmin yang dapat menolak kuitansi.");
      }

      return prisma.tblKwitansi.update({
        where: { id },
        data: {
          status: "DITOLAK",
          paKpaUserId: session.userId,
          paKpaNama: session.namaLengkap,
          paKpaNip: (session as any).nip || null,
          catatan: catatan || "Kuitansi dikembalikan/ditolak oleh PA/KPA",
        },
      });
    }

    if (statusTarget === "DIBATALKAN") {
      return prisma.tblKwitansi.update({
        where: { id },
        data: {
          status: "DRAFT",
          catatan: catatan || "Pengajuan dibatalkan",
        },
      });
    }

    throw new Error(`Aksi status ${statusTarget} tidak didukung.`);
  },

  /**
   * Mengambil opsi sub kegiatan yang tersedia sesuai penugasan PPTK atau kewenangan OPD
   */
  async getAvailableSubKegiatan(
    session: SessionPayload,
    params: { tahunAnggaran?: number; opdId?: string; kd_skpd?: string }
  ) {
    const tahunAnggaran = params.tahunAnggaran || session.tahunAnggaran || 2026;

    let targetKdSkpd = params.kd_skpd;
    if (!targetKdSkpd && params.opdId) {
      const opd = await prisma.opd.findUnique({
        where: { id: params.opdId },
        select: { kd_skpd: true },
      });
      targetKdSkpd = opd?.kd_skpd;
    }

    // Jika bukan superadmin, kunci ke OPD milik user
    if (session.roleKode !== "0" && session.roleKode !== "SUPERADMIN") {
      targetKdSkpd = session.opdKode || targetKdSkpd;
    }

    const where: Prisma.TrskpdWhereInput = {
      tahunAnggaran,
    };

    if (targetKdSkpd) {
      where.kd_skpd = targetKdSkpd;
    }

    // Aturan penugasan PPTK:
    // Jika user adalah PPTK (dan bukan PA/KPA atau Superadmin)
    if (isPptk(session) && !isPaKpa(session)) {
      // Cek apakah user memiliki sub kegiatan yang spesifik ditugaskan ke dia
      const assignedCount = await prisma.trskpd.count({
        where: {
          tahunAnggaran,
          kd_skpd: targetKdSkpd,
          pptkUserId: session.userId,
        },
      });

      if (assignedCount > 0) {
        where.pptkUserId = session.userId;
      }
      // Jika belum ada yang di-assign secara spesifik di database (misal data baru diimport),
      // tetap izinkan memilih sub kegiatan di OPD-nya
    }

    const list = await prisma.trskpd.findMany({
      where,
      select: {
        id: true,
        tahunAnggaran: true,
        opdId: true,
        unitKerjaId: true,
        kd_skpd: true,
        nm_skpd: true,
        kd_unit: true,
        nm_unit: true,
        kd_program: true,
        nm_program: true,
        kd_kegiatan: true,
        nm_kegiatan: true,
        kd_sub_kegiatan: true,
        nm_sub_kegiatan: true,
        totalAnggaran: true,
        totalAnggaran_ubah: true,
        pptkUserId: true,
        pptkNama: true,
        pptkNip: true,
      },
      orderBy: [{ kd_sub_kegiatan: "asc" }],
    });

    return list;
  },

  /**
   * Mengambil rekening belanja (Trdrka) untuk sub kegiatan terpilih
   */
  async getAvailableRekening(params: {
    tahunAnggaran: number;
    kd_skpd: string;
    kd_sub_kegiatan: string;
  }) {
    const list = await prisma.trdrka.findMany({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
      },
      select: {
        id: true,
        kd_rek6: true,
        nm_rek6: true,
        nilai: true,
        nilai_ubah: true,
      },
      orderBy: { kd_rek6: "asc" },
    });

    return list;
  },

  /**
   * Mengambil daftar Sumber Dana dari rincian RKA (Trdpo) untuk sub kegiatan & rekening terpilih.
   * Jika rincian RKA belum memiliki kd_sumdan, fallback ke Master Sumber Dana aktif (ms_sumber_dana).
   */
  async getAvailableSumberDana(params: {
    tahunAnggaran: number;
    kd_skpd: string;
    kd_sub_kegiatan: string;
    kd_rek6: string;
  }) {
    const dpoRows = await prisma.trdpo.findMany({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        kd_rek6: params.kd_rek6,
        kd_sumdan: { not: null },
      },
      select: {
        kd_sumdan: true,
        total: true,
        total_ubah: true,
      },
    });

    const paguMap = new Map<string, number>();
    for (const row of dpoRows) {
      const kd = (row.kd_sumdan || "").trim();
      if (!kd) continue;
      const nilai = Number(row.total_ubah ?? row.total ?? 0);
      paguMap.set(kd, (paguMap.get(kd) || 0) + nilai);
    }

    if (paguMap.size > 0) {
      const codes = Array.from(paguMap.keys()).sort();
      const masterRows = await prisma.sumberDana.findMany({
        where: { kd_sumdan: { in: codes } },
        select: { kd_sumdan: true, nm_sumdan: true },
      });
      const masterMap = new Map(masterRows.map((m) => [m.kd_sumdan, m.nm_sumdan]));

      const items = codes.map((kd) => ({
        kd_sumdan: kd,
        nm_sumdan: masterMap.get(kd) || kd,
        paguRka: paguMap.get(kd) || 0,
        fromRka: true,
      }));

      return { items, isFallback: false };
    }

    const masterList = await prisma.sumberDana.findMany({
      where: { isActive: true },
      select: { kd_sumdan: true, nm_sumdan: true },
      orderBy: { kd_sumdan: "asc" },
    });

    return {
      items: masterList.map((m) => ({
        kd_sumdan: m.kd_sumdan,
        nm_sumdan: m.nm_sumdan,
        paguRka: 0,
        fromRka: false,
      })),
      isFallback: true,
    };
  },

  /**
   * Menghitung sisa penyediaan dana (Jumlah nilai SPD terbit - Nilai kuitansi perkegiatan per rekening)
   */
  async getSisaPenyediaanDana(params: {
    tahunAnggaran: number;
    kd_skpd: string;
    kd_sub_kegiatan: string;
    kd_rek6: string;
    excludeKwitansiId?: string;
  }) {
    // 1. Total Nilai SPD Terbit untuk sub kegiatan dan rekening ini
    const spdSum = await prisma.spd.aggregate({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        kd_rek6: params.kd_rek6,
        status: "AKTIF",
      },
      _sum: { nilai: true },
    });
    const totalSpd = Number(spdSum._sum.nilai || 0);

    // 2. Akumulasi Kuitansi yang sudah diajukan/disetujui/dibukukan (kecuali yang ditolak & MULTI)
    const kwitansiSum = await prisma.tblKwitansi.aggregate({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        kd_rek6: params.kd_rek6,
        jns_beban: { not: "MULTI" },
        status: { notIn: ["DITOLAK"] },
        ...(params.excludeKwitansiId ? { id: { not: params.excludeKwitansiId } } : {}),
      },
      _sum: { nilai: true },
    });
    const totalKuitansi = Number(kwitansiSum._sum.nilai || 0);

    // 3. Pagu DPA Anggaran
    const trdrka = await prisma.trdrka.findFirst({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        kd_rek6: params.kd_rek6,
      },
      select: {
        nilai: true,
        nilai_ubah: true,
      },
    });
    const paguDpa = Number(trdrka?.nilai_ubah || trdrka?.nilai || 0);

    const sisaPenyediaanDana = totalSpd - totalKuitansi;

    return {
      paguDpa,
      totalSpd,
      totalKuitansi,
      sisaPenyediaanDana,
    };
  },

  /**
   * Laporan Register Kuitansi
   */
  async getRegisterKwitansi(
    session: SessionPayload,
    params: {
      tahunAnggaran?: number;
      opdId?: string;
      unitKerjaId?: string;
      kd_unit?: string;
      status?: string;
      jns_beban?: string;
      tglMulai?: string;
      tglSelesai?: string;
    }
  ) {
    const where: Prisma.TblKwitansiWhereInput = {};

    if (params.tahunAnggaran) {
      where.tahunAnggaran = params.tahunAnggaran;
    }

    if (session.roleKode !== "0" && session.roleKode !== "SUPERADMIN") {
      if (session.opdId) {
        where.opdId = session.opdId;
      }
    } else if (params.opdId) {
      where.opdId = params.opdId;
    }

    if (params.unitKerjaId && params.unitKerjaId !== "ALL") {
      where.unitKerjaId = params.unitKerjaId;
    }

    if (params.kd_unit) {
      where.kd_unit = params.kd_unit;
    }

    if (params.status && params.status !== "SEMUA") {
      where.status = params.status;
    }

    if (params.jns_beban === "MULTI") {
      where.jns_beban = "MULTI";
    } else if (params.jns_beban && params.jns_beban !== "SEMUA") {
      where.jns_beban = params.jns_beban;
    } else {
      where.jns_beban = { not: "MULTI" };
    }

    if (params.tglMulai || params.tglSelesai) {
      where.tanggal = {};
      if (params.tglMulai) {
        where.tanggal.gte = new Date(params.tglMulai);
      }
      if (params.tglSelesai) {
        const endDate = new Date(params.tglSelesai);
        endDate.setHours(23, 59, 59, 999);
        where.tanggal.lte = endDate;
      }
    }

    const items = await prisma.tblKwitansi.findMany({
      where,
      include: {
        penerimaList: true,
        potonganList: true,
        opd: { select: { id: true, kd_skpd: true, nm_skpd: true } },
        unitKerja: { select: { id: true, kd_unit: true, nm_unit: true } },
      },
      orderBy: [{ tanggal: "asc" }, { nomor: "asc" }],
    });

    // Hitung ringkasan
    let totalKuitansi = items.length;
    let totalNilaiBruto = 0;
    let totalNilaiPotongan = 0;
    let totalNilaiBersih = 0;

    for (const item of items) {
      if (item.status !== "DITOLAK") {
        totalNilaiBruto += Number(item.nilai || 0);
        totalNilaiPotongan += Number(item.nilai_potongan || 0);
        totalNilaiBersih += Number(item.nilai_bersih || 0);
      }
    }

    // Hitung SPD Terbit (AKTIF) berdasarkan tahunAnggaran & OPD
    const targetOpdId =
      session.roleKode !== "0" && session.roleKode !== "SUPERADMIN"
        ? session.opdId || undefined
        : params.opdId || undefined;

    let targetKdSkpd: string | undefined;
    if (targetOpdId) {
      const opdRow = await prisma.opd.findUnique({
        where: { id: targetOpdId },
        select: { kd_skpd: true },
      });
      targetKdSkpd = opdRow?.kd_skpd;
    }

    const spdGrouped = await prisma.spd.groupBy({
      by: ["kd_sub_kegiatan", "kd_rek6"],
      where: {
        ...(params.tahunAnggaran ? { tahunAnggaran: params.tahunAnggaran } : {}),
        ...(targetKdSkpd ? { kd_skpd: targetKdSkpd } : {}),
        status: "AKTIF",
      },
      _sum: { nilai: true },
    });

    const spdRows = spdGrouped.map((g) => ({
      kd_sub_kegiatan: g.kd_sub_kegiatan,
      kd_rek6: g.kd_rek6,
      nilai: Number(g._sum.nilai || 0),
    }));

    const totalSpdTerbit = spdRows.reduce((acc, r) => acc + r.nilai, 0);
    const sisaSpd = totalSpdTerbit - totalNilaiBruto;

    return {
      summary: {
        totalKuitansi,
        totalNilaiBruto,
        totalNilaiPotongan,
        totalNilaiBersih,
        totalSpdTerbit,
        sisaSpd,
      },
      spdRows,
      items,
    };
  },

  async getAvailablePengadaanForKwitansi(params: {
    tahunAnggaran: number;
    kd_skpd: string;
    kd_sub_kegiatan?: string;
    kd_rek6: string;
    excludeKwitansiId?: string;
  }) {
    const jenis = getPengadaanJenisByRekening(params.kd_rek6);
    if (!jenis) return [];

    const { headerTable, detailTable } = getPengadaanTablesByJenis(jenis);
    let currentNoBukti: string | null = null;
    if (params.excludeKwitansiId) {
      const nbRows = await prisma.$queryRawUnsafe<Array<{ no_bukti: string | null }>>(
        `SELECT no_bukti FROM tbl_kwitansi WHERE id = $1 LIMIT 1`,
        params.excludeKwitansiId
      );
      currentNoBukti = nbRows[0]?.no_bukti?.trim() || null;
    }

    const conditions: string[] = [
      `h."tahunAnggaran" = $1`,
      `h.kd_skpd = $2`,
      `COALESCE(h.terima, 0) = 1`,
    ];
    const queryParams: any[] = [params.tahunAnggaran, params.kd_skpd];
    let idx = 3;

    if (currentNoBukti) {
      conditions.push(`(COALESCE(h.bayar, 0) = 0 OR h.no_bukti = $${idx++})`);
      queryParams.push(currentNoBukti);
    } else {
      conditions.push(`COALESCE(h.bayar, 0) = 0`);
    }

    if (params.kd_sub_kegiatan) {
      conditions.push(`EXISTS (
        SELECT 1 FROM ${detailTable} dx
        WHERE dx."headerId" = h.id
          AND dx.kd_sub_kegiatan = $${idx++}
          AND dx.kd_rek6 = $${idx++}
      )`);
      queryParams.push(params.kd_sub_kegiatan, params.kd_rek6);
    }

    const rows = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        no_bukti: string;
        tgl_bukti: Date;
        no_bap: string | null;
        tgl_bap: Date | null;
        rekanan: string;
        keterangan: string | null;
        total_nilai: unknown;
      }>
    >(
      `SELECT h.id, h.no_bukti, h.tgl_bukti, h.no_bap, h.tgl_bap,
              h.rekanan, h.keterangan,
              COALESCE(SUM(d.total), 0) AS total_nilai
       FROM ${headerTable} h
       LEFT JOIN ${detailTable} d ON d."headerId" = h.id
       WHERE ${conditions.join(" AND ")}
       GROUP BY h.id
       ORDER BY h.tgl_bukti DESC, h.no_bukti DESC`,
      ...queryParams
    );

    return rows.map((r) => ({
      id: r.id,
      no_bukti: r.no_bukti,
      tgl_bukti: new Date(r.tgl_bukti).toISOString().slice(0, 10),
      no_bap: r.no_bap,
      tgl_bap: r.tgl_bap ? new Date(r.tgl_bap).toISOString().slice(0, 10) : null,
      rekanan: r.rekanan,
      keterangan: r.keterangan,
      total_nilai: Number(r.total_nilai || 0),
    }));
  },
};

