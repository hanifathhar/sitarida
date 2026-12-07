import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { buildActiveOpdWhere } from "@/lib/opd-filter";
import type { SessionPayload } from "@/lib/session";
import { isPengajuanAuthorized } from "./pengajuan.service";

export type JnsBelanjaType = "PERSEDIAAN" | "MODAL";
export type TujuanPemesananType = "PEJABAT PEMBUAT KOMITMEN" | "PEJABAT PENGADAAN";

const PAKET_UNITS = new Set(["paket", "set", "tahun"]);
export function isPaketSatuan(satuan: string): boolean {
  return PAKET_UNITS.has((satuan || "").trim().toLowerCase());
}

export function isSuperadminUser(session: SessionPayload): boolean {
  const roleKode = (session.roleKode || "").toUpperCase();
  return roleKode === "0" || roleKode === "SUPERADMIN";
}

export function isNotaPemesananAuthorized(session: SessionPayload): boolean {
  if (isSuperadminUser(session)) return true;
  const perms = session.permissions || [];
  if (perms.includes("menu:penatausahaan:pengajuan-nota-pemesanan")) return true;
  return isPengajuanAuthorized(session);
}

export function isRekeningMatchingJenisBelanja(
  kd_rek6: string,
  jns_belanja: JnsBelanjaType
): boolean {
  const kode = kd_rek6.trim();
  if (jns_belanja === "PERSEDIAAN") {
    return (
      kode.startsWith("5.1.02.01") ||
      kode.startsWith("5.1.02.05") ||
      kode.startsWith("5.1.02.06")
    );
  }
  return kode.startsWith("5.2");
}

export interface NotaPemesananDetailInput {
  trdpoId?: string | null;
  sshId?: string | null;
  jumlah: number;
  harga?: number;
}

export interface SaveNotaPemesananInput {
  no_pemesanan?: string;
  no_rup?: string | null;
  tgl_pemesanan: string;
  tujuan?: TujuanPemesananType;
  dari?: string | null;
  tahunAnggaran: number;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  jns_belanja: JnsBelanjaType;
  details: NotaPemesananDetailInput[];
}

export const notaPemesananService = {
  async getScopeOptions(session: SessionPayload) {
    const isSuperadmin = isSuperadminUser(session);
    const isCrossOpd = isSuperadmin || Boolean(session.isCrossOpd);

    const [opds, units] = await Promise.all([
      prisma.opd.findMany({
        where: buildActiveOpdWhere(
          session.tahunAnggaran,
          isCrossOpd ? undefined : { id: session.opdId || undefined }
        ),
        orderBy: { kd_skpd: "asc" },
        select: { id: true, kd_skpd: true, nm_skpd: true },
      }),
      prisma.unitKerja.findMany({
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
        select: { id: true, opdId: true, kd_unit: true, nm_unit: true },
      }),
    ]);

    return {
      isSuperadmin,
      isCrossOpd,
      tahunAnggaran: session.tahunAnggaran || 2026,
      opds,
      units,
    };
  },

  /**
   * Sub kegiatan berdasarkan penugasan PPTK (ketat untuk selain Superadmin)
   */
  async getSubKegiatan(
    session: SessionPayload,
    params: { tahunAnggaran: number; kd_skpd?: string }
  ) {
    const isSuperadmin = isSuperadminUser(session);
    const targetSkpd = isSuperadmin
      ? params.kd_skpd
      : session.opdKode || params.kd_skpd;

    const where: any = {
      tahunAnggaran: params.tahunAnggaran,
    };
    if (targetSkpd) {
      where.kd_skpd = targetSkpd;
    }

    // Ketat: kecuali superadmin, hanya tampilkan sub kegiatan yang pptkUserId-nya adalah user login
    if (!isSuperadmin) {
      where.pptkUserId = session.userId;
    }

    return prisma.trskpd.findMany({
      where,
      select: {
        id: true,
        kd_skpd: true,
        nm_skpd: true,
        kd_unit: true,
        nm_unit: true,
        kd_sub_kegiatan: true,
        nm_sub_kegiatan: true,
        pptkUserId: true,
        pptkNama: true,
        pptkNip: true,
      },
      orderBy: { kd_sub_kegiatan: "asc" },
    });
  },

  /**
   * Rekening belanja dari trdrka sesuai jenis belanja (PERSEDIAAN / MODAL)
   */
  async getRekeningByJenis(params: {
    tahunAnggaran: number;
    kd_skpd: string;
    kd_sub_kegiatan: string;
    jns_belanja: JnsBelanjaType;
  }) {
    const jenisWhere =
      params.jns_belanja === "PERSEDIAAN"
        ? {
            OR: [
              { kd_rek6: { startsWith: "5.1.02.01" } },
              { kd_rek6: { startsWith: "5.1.02.05" } },
              { kd_rek6: { startsWith: "5.1.02.06" } },
            ],
          }
        : {
            kd_rek6: { startsWith: "5.2" },
          };

    return prisma.trdrka.findMany({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        ...jenisWhere,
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
  },

  /**
   * Rincian barang dari trdpo beserta sisa volume yang belum dipesan
   */
  async getTrdpoBarang(params: {
    tahunAnggaran: number;
    kd_skpd: string;
    kd_sub_kegiatan: string;
    kd_rek6: string;
    excludeHeaderId?: string;
  }) {
    const trdpoList = await prisma.trdpo.findMany({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        kd_rek6: params.kd_rek6,
      },
      select: {
        id: true,
        kd_barang: true,
        uraian: true,
        satuan: true,
        satuan_ubah: true,
        volume: true,
        volume_ubah: true,
        harga: true,
        harga_ubah: true,
        total: true,
        total_ubah: true,
      },
      orderBy: [{ kd_barang: "asc" }, { uraian: "asc" }],
    });

    const orderedRows = await prisma.$queryRawUnsafe<
      Array<{
        trdpoId: string | null;
        total_qty: unknown;
        total_nilai: unknown;
      }>
    >(
      `SELECT "trdpoId",
              COALESCE(SUM(jumlah), 0) AS total_qty,
              COALESCE(SUM(total), 0) AS total_nilai
       FROM trdpemesanan_brg
       WHERE "tahunAnggaran" = $1
         AND kd_skpd = $2
         AND kd_sub_kegiatan = $3
         AND kd_rek6 = $4
         ${params.excludeHeaderId ? `AND "headerId" <> $5` : ""}
       GROUP BY "trdpoId"`,
      ...(params.excludeHeaderId
        ? [
            params.tahunAnggaran,
            params.kd_skpd,
            params.kd_sub_kegiatan,
            params.kd_rek6,
            params.excludeHeaderId,
          ]
        : [
            params.tahunAnggaran,
            params.kd_skpd,
            params.kd_sub_kegiatan,
            params.kd_rek6,
          ])
    );

    const orderedByTrdpoId = new Map<string, { qty: number; nilai: number }>();
    let totalOrderedAll = 0;
    for (const r of orderedRows) {
      const q = Number(r.total_qty || 0);
      const n = Number(r.total_nilai || 0);
      totalOrderedAll += n;
      if (r.trdpoId) {
        const prev = orderedByTrdpoId.get(r.trdpoId) || { qty: 0, nilai: 0 };
        orderedByTrdpoId.set(r.trdpoId, { qty: prev.qty + q, nilai: prev.nilai + n });
      }
    }

    const trdrkaInfo = await prisma.trdrka.findFirst({
      where: {
        tahunAnggaran: params.tahunAnggaran,
        kd_skpd: params.kd_skpd,
        kd_sub_kegiatan: params.kd_sub_kegiatan,
        kd_rek6: params.kd_rek6,
      },
      select: { nilai: true, nilai_ubah: true },
    });
    const paguUbah = Number(trdrkaInfo?.nilai_ubah || 0);
    const paguAwal = Number(trdrkaInfo?.nilai || 0);
    const paguRekening = paguUbah > 0 ? paguUbah : paguAwal;
    const sisaPaguRekening = Math.max(0, paguRekening - totalOrderedAll);

    const items = trdpoList.map((item) => {
      const volUbah = Number(item.volume_ubah || 0);
      const volAwal = Number(item.volume || 0);
      const volumeAnggaran = volUbah > 0 ? volUbah : volAwal;

      const hrgUbah = Number(item.harga_ubah || 0);
      const hrgAwal = Number(item.harga || 0);
      const harga = hrgUbah > 0 ? hrgUbah : hrgAwal;

      const totUbah = Number(item.total_ubah || 0);
      const totAwal = Number(item.total || 0);
      const totalAnggaran =
        totUbah > 0 ? totUbah : totAwal > 0 ? totAwal : volumeAnggaran * harga;

      const satuan = item.satuan_ubah?.trim() || item.satuan || "-";
      const isPaketMode = isPaketSatuan(satuan);
      const ord = orderedByTrdpoId.get(item.id) || { qty: 0, nilai: 0 };
      const volumeTerpesan = ord.qty;
      const anggaranTerpesan = ord.nilai;
      const sisaVolume = Math.max(0, volumeAnggaran - volumeTerpesan);
      const sisaAnggaran = Math.max(0, totalAnggaran - anggaranTerpesan);

      return {
        trdpoId: item.id,
        kd_barang: item.kd_barang || item.id.slice(0, 12),
        nm_barang: item.uraian,
        satuan,
        harga,
        volumeAnggaran,
        volumeTerpesan,
        sisaVolume,
        totalAnggaran,
        anggaranTerpesan,
        sisaAnggaran,
        isPaketMode,
      };
    });

    return { items, paguRekening, sisaPaguRekening };
  },

  /**
   * Daftar barang dari Standar Harga (SSH / SBU / HSPK / ASB)
   */
  async getSshBarang(params: {
    tahunAnggaran: number;
    search?: string;
    limit?: number;
  }) {
    const baseWhere: any = { isActive: true };
    if (params.search?.trim()) {
      const q = params.search.trim();
      baseWhere.OR = [
        { kd_barang: { contains: q, mode: "insensitive" } },
        { kd_kelompok: { contains: q, mode: "insensitive" } },
        { uraianBarang: { contains: q, mode: "insensitive" } },
        { spesifikasi: { contains: q, mode: "insensitive" } },
      ];
    }

    const countForYear = await prisma.standarHarga.count({
      where: { isActive: true, tahunAnggaran: params.tahunAnggaran },
    });

    const list = await prisma.standarHarga.findMany({
      where: {
        ...baseWhere,
        ...(countForYear > 0 ? { tahunAnggaran: params.tahunAnggaran } : {}),
      },
      select: {
        id: true,
        jenis: true,
        kd_kelompok: true,
        kd_barang: true,
        uraianBarang: true,
        spesifikasi: true,
        satuan: true,
        hargaSatuan: true,
      },
      take: params.limit || 60,
      orderBy: [{ jenis: "asc" }, { uraianBarang: "asc" }],
    });

    return list.map((it) => ({
      sshId: it.id,
      jenis: it.jenis,
      kd_barang: it.kd_barang || it.kd_kelompok,
      nm_barang: it.spesifikasi
        ? `${it.uraianBarang} (${it.spesifikasi})`
        : it.uraianBarang,
      satuan: it.satuan,
      harga: Number(it.hargaSatuan || 0),
    }));
  },

  async getNextNoPemesanan(tahunAnggaran: number, kd_skpd: string): Promise<string> {
    const rows = await prisma.$queryRawUnsafe<Array<{ cnt: unknown }>>(
      `SELECT COUNT(*) AS cnt FROM trhpmesanan_brg WHERE "tahunAnggaran" = $1 AND kd_skpd = $2`,
      tahunAnggaran,
      kd_skpd
    );
    const nextNum = Number(rows[0]?.cnt || 0) + 1;
    const pad = String(nextNum).padStart(4, "0");
    return `${pad}/NP-BRG/${kd_skpd}/${tahunAnggaran}`;
  },

  async listNotaPemesanan(
    session: SessionPayload,
    params: {
      tahunAnggaran: number;
      kd_skpd?: string;
      kd_unit?: string;
      jns_belanja?: string;
      search?: string;
    }
  ) {
    const isSuperadmin = isSuperadminUser(session);
    const conditions: string[] = [`h."tahunAnggaran" = $1`];
    const queryParams: any[] = [params.tahunAnggaran];
    let idx = 2;

    if (!isSuperadmin) {
      if (session.opdKode) {
        conditions.push(`h.kd_skpd = $${idx++}`);
        queryParams.push(session.opdKode);
      }
      conditions.push(`(h."pptkUserId" = $${idx} OR h."createdByUserId" = $${idx})`);
      queryParams.push(session.userId);
      idx++;
    } else if (params.kd_skpd) {
      conditions.push(`h.kd_skpd = $${idx++}`);
      queryParams.push(params.kd_skpd);
    }

    if (params.kd_unit) {
      conditions.push(`h.kd_unit = $${idx++}`);
      queryParams.push(params.kd_unit);
    }

    if (params.jns_belanja && params.jns_belanja !== "ALL") {
      conditions.push(`h.jns_belanja::text = $${idx++}`);
      queryParams.push(params.jns_belanja);
    }

    if (params.search?.trim()) {
      const q = `%${params.search.trim()}%`;
      conditions.push(
        `(h.no_pemesanan ILIKE $${idx} OR h.nm_sub_kegiatan ILIKE $${idx} OR h.nm_rek6 ILIKE $${idx} OR COALESCE(h.keterangan, '') ILIKE $${idx})`
      );
      queryParams.push(q);
      idx++;
    }

    const rows = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        tahunAnggaran: number;
        no_pemesanan: string;
        no_rup: string | null;
        tgl_pemesanan: Date;
        tujuan: string;
        dari: string | null;
        kd_skpd: string;
        nm_skpd: string;
        kd_unit: string | null;
        nm_unit: string | null;
        keterangan: string | null;
        kd_sub_kegiatan: string;
        nm_sub_kegiatan: string;
        kd_rek6: string;
        nm_rek6: string;
        jns_belanja: string;
        status: number;
        pptkNama: string | null;
        pptkNip: string | null;
        jumlah_item: unknown;
        total_nilai: unknown;
        is_ordered: boolean;
      }>
    >(
      `SELECT h.id, h."tahunAnggaran", h.no_pemesanan, h.no_rup, h.tgl_pemesanan,
              h.tujuan::text AS tujuan, h.dari,
              h.kd_skpd, h.nm_skpd, h.kd_unit, h.nm_unit, h.keterangan,
              h.kd_sub_kegiatan, h.nm_sub_kegiatan, h.kd_rek6, h.nm_rek6,
              h.jns_belanja::text AS jns_belanja, COALESCE(h.status, 0) AS status,
              h."pptkNama", h."pptkNip",
              COUNT(d.id) AS jumlah_item,
              COALESCE(SUM(d.total), 0) AS total_nilai,
              (
                COALESCE(h.status, 0) = 1
                OR EXISTS (
                  SELECT 1 FROM trhpenerimaan_brg p
                  WHERE p.no_pemesanan = h.no_pemesanan AND p."tahunAnggaran" = h."tahunAnggaran"
                )
                OR EXISTS (
                  SELECT 1 FROM trhpengadaan_modal m
                  WHERE m.no_pemesanan = h.no_pemesanan AND m."tahunAnggaran" = h."tahunAnggaran"
                )
              ) AS is_ordered
       FROM trhpmesanan_brg h
       LEFT JOIN trdpemesanan_brg d ON d."headerId" = h.id
       WHERE ${conditions.join(" AND ")}
       GROUP BY h.id
       ORDER BY h.tgl_pemesanan DESC, h.no_pemesanan DESC`,
      ...queryParams
    );

    return rows.map((r) => {
      const statusNum = Number(r.status || 0) === 1 || Boolean(r.is_ordered) ? 1 : 0;
      return {
        ...r,
        tgl_pemesanan: new Date(r.tgl_pemesanan).toISOString().slice(0, 10),
        jumlah_item: Number(r.jumlah_item || 0),
        total_nilai: Number(r.total_nilai || 0),
        status: statusNum,
        isOrdered: statusNum === 1,
      };
    });
  },

  async getNotaPemesananById(session: SessionPayload, id: string) {
    const headers = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        tahunAnggaran: number;
        no_pemesanan: string;
        no_rup: string | null;
        tgl_pemesanan: Date;
        tujuan: string;
        dari: string | null;
        kd_skpd: string;
        nm_skpd: string;
        kd_unit: string | null;
        nm_unit: string | null;
        keterangan: string | null;
        kd_sub_kegiatan: string;
        nm_sub_kegiatan: string;
        kd_rek6: string;
        nm_rek6: string;
        jns_belanja: string;
        status: number;
        pptkUserId: string | null;
        pptkNama: string | null;
        pptkNip: string | null;
        createdByUserId: string | null;
      }>
    >(
      `SELECT id, "tahunAnggaran", no_pemesanan, no_rup, tgl_pemesanan,
              tujuan::text AS tujuan, dari,
              kd_skpd, nm_skpd, kd_unit, nm_unit, keterangan,
              kd_sub_kegiatan, nm_sub_kegiatan, kd_rek6, nm_rek6,
              jns_belanja::text AS jns_belanja, COALESCE(status, 0) AS status,
              "pptkUserId", "pptkNama", "pptkNip", "createdByUserId"
       FROM trhpmesanan_brg
       WHERE id = $1`,
      id
    );

    const header = headers[0];
    if (!header) {
      throw new Error("Nota pemesanan tidak ditemukan.");
    }

    if (!isSuperadminUser(session)) {
      if (session.opdKode && header.kd_skpd !== session.opdKode) {
        throw new Error("Akses ditolak ke Nota Pemesanan OPD lain.");
      }
      if (
        header.pptkUserId !== session.userId &&
        header.createdByUserId !== session.userId
      ) {
        throw new Error("Akses ditolak. Nota pemesanan bukan penugasan PPTK Anda.");
      }
    }

    const [details, trskpdInfo, trdrkaInfo] = await Promise.all([
      prisma.$queryRawUnsafe<
        Array<{
          id: string;
          trdpoId: string | null;
          sshId: string | null;
          kd_barang: string;
          nm_barang: string;
          jumlah: unknown;
          harga: unknown;
          satuan: string;
          total: unknown;
        }>
      >(
        `SELECT id, "trdpoId", "sshId", kd_barang, nm_barang, jumlah, harga, satuan, total
         FROM trdpemesanan_brg
         WHERE "headerId" = $1
         ORDER BY kd_barang ASC, nm_barang ASC`,
        id
      ),
      prisma.trskpd.findFirst({
        where: {
          tahunAnggaran: header.tahunAnggaran,
          kd_skpd: header.kd_skpd,
          kd_sub_kegiatan: header.kd_sub_kegiatan,
        },
        select: {
          kd_program: true,
          nm_program: true,
          kd_kegiatan: true,
          nm_kegiatan: true,
          pptkNama: true,
          pptkNip: true,
        },
      }),
      prisma.trdrka.findFirst({
        where: {
          tahunAnggaran: header.tahunAnggaran,
          kd_skpd: header.kd_skpd,
          kd_sub_kegiatan: header.kd_sub_kegiatan,
          kd_rek6: header.kd_rek6,
        },
        select: { nilai: true, nilai_ubah: true },
      }),
    ]);

    const paguUbah = Number(trdrkaInfo?.nilai_ubah || 0);
    const paguAwal = Number(trdrkaInfo?.nilai || 0);
    const paguAnggaran = paguUbah > 0 ? paguUbah : paguAwal;

    return {
      ...header,
      status: Number(header.status || 0),
      tgl_pemesanan: new Date(header.tgl_pemesanan).toISOString().slice(0, 10),
      kd_program: trskpdInfo?.kd_program || "",
      nm_program: trskpdInfo?.nm_program || "",
      kd_kegiatan: trskpdInfo?.kd_kegiatan || "",
      nm_kegiatan: trskpdInfo?.nm_kegiatan || "",
      pptkNama: header.pptkNama || trskpdInfo?.pptkNama || "",
      pptkNip: header.pptkNip || trskpdInfo?.pptkNip || "",
      paguAnggaran,
      details: details.map((d) => ({
        ...d,
        jumlah: Number(d.jumlah || 0),
        harga: Number(d.harga || 0),
        total: Number(d.total || 0),
      })),
    };
  },

  async saveNotaPemesanan(
    session: SessionPayload,
    input: SaveNotaPemesananInput,
    editId?: string
  ) {
    const isSuperadmin = isSuperadminUser(session);

    if (editId) {
      const existing = await this.getNotaPemesananById(session, editId);
      if (Number(existing.status || 0) === 1) {
        throw new Error(
          "Nota pemesanan sudah diorder (status = 1) dan terkunci, tidak dapat diubah."
        );
      }
    }

    if (!input.kd_skpd || !input.kd_sub_kegiatan || !input.kd_rek6) {
      throw new Error("SKPD, Sub Kegiatan, dan Rekening Belanja wajib dipilih.");
    }
    if (!["PERSEDIAAN", "MODAL"].includes(input.jns_belanja)) {
      throw new Error("Jenis belanja harus PERSEDIAAN atau MODAL.");
    }
    if (!isRekeningMatchingJenisBelanja(input.kd_rek6, input.jns_belanja)) {
      throw new Error(
        `Rekening ${input.kd_rek6} tidak sesuai dengan jenis belanja ${input.jns_belanja}.`
      );
    }
    if (!input.details || input.details.length === 0) {
      throw new Error("Minimal harus ada 1 rincian barang yang dipesan.");
    }

    // Validasi penugasan PPTK (kecuali superadmin)
    const trskpd = await prisma.trskpd.findFirst({
      where: {
        tahunAnggaran: input.tahunAnggaran,
        kd_skpd: input.kd_skpd,
        kd_sub_kegiatan: input.kd_sub_kegiatan,
      },
      select: {
        pptkUserId: true,
        pptkNama: true,
        pptkNip: true,
      },
    });

    if (!isSuperadmin) {
      if (!trskpd || trskpd.pptkUserId !== session.userId) {
        throw new Error("Sub kegiatan ini bukan penugasan PPTK Anda.");
      }
    }

    // Resolve trdpo items & validasi sisa volume / sisa anggaran / SSH
    const { items: availableItems, sisaPaguRekening } = await this.getTrdpoBarang({
      tahunAnggaran: input.tahunAnggaran,
      kd_skpd: input.kd_skpd,
      kd_sub_kegiatan: input.kd_sub_kegiatan,
      kd_rek6: input.kd_rek6,
      excludeHeaderId: editId,
    });
    const trdpoMap = new Map(availableItems.map((it) => [it.trdpoId, it]));

    const sshIds = input.details
      .map((d) => d.sshId)
      .filter((x): x is string => Boolean(x));
    const sshMap = new Map<
      string,
      {
        id: string;
        kd_barang: string;
        nm_barang: string;
        satuan: string;
        harga: number;
      }
    >();
    if (sshIds.length > 0) {
      const sshRows = await prisma.standarHarga.findMany({
        where: { id: { in: sshIds } },
        select: {
          id: true,
          kd_kelompok: true,
          kd_barang: true,
          uraianBarang: true,
          spesifikasi: true,
          satuan: true,
          hargaSatuan: true,
        },
      });
      for (const s of sshRows) {
        sshMap.set(s.id, {
          id: s.id,
          kd_barang: s.kd_barang || s.kd_kelompok,
          nm_barang: s.spesifikasi
            ? `${s.uraianBarang} (${s.spesifikasi})`
            : s.uraianBarang,
          satuan: s.satuan,
          harga: Number(s.hargaSatuan || 0),
        });
      }
    }

    const resolvedDetails: Array<{
      trdpoId: string | null;
      sshId: string | null;
      kd_barang: string;
      nm_barang: string;
      jumlah: number;
      harga: number;
      satuan: string;
      total: number;
    }> = [];

    const aggregatedQty = new Map<string, number>();
    const aggregatedNilai = new Map<string, number>();
    let totalNota = 0;

    for (const d of input.details) {
      const qty = Number(d.jumlah || 0);
      if (qty <= 0) {
        throw new Error("Jumlah pemesanan barang harus lebih besar dari 0.");
      }

      if (d.trdpoId) {
        const ref = trdpoMap.get(d.trdpoId);
        if (!ref) {
          throw new Error(
            "Rincian barang tidak ditemukan pada TRDPO kegiatan/rekening terpilih."
          );
        }

        if (ref.isPaketMode) {
          const hargaInput = Number(d.harga ?? ref.harga);
          if (hargaInput <= 0) {
            throw new Error(`Harga untuk "${ref.nm_barang}" harus lebih dari 0.`);
          }
          const lineTotal = qty * hargaInput;
          const totalNilaiItem = (aggregatedNilai.get(d.trdpoId) || 0) + lineTotal;
          if (totalNilaiItem > ref.sisaAnggaran + 0.01) {
            throw new Error(
              `Total anggaran pesanan untuk "${ref.nm_barang}" melebihi sisa anggaran TRDPO (${ref.sisaAnggaran}).`
            );
          }
          aggregatedNilai.set(d.trdpoId, totalNilaiItem);
          totalNota += lineTotal;

          resolvedDetails.push({
            trdpoId: ref.trdpoId,
            sshId: null,
            kd_barang: ref.kd_barang,
            nm_barang: ref.nm_barang,
            jumlah: qty,
            harga: hargaInput,
            satuan: ref.satuan,
            total: lineTotal,
          });
        } else {
          const totalQtyForItem = (aggregatedQty.get(d.trdpoId) || 0) + qty;
          if (totalQtyForItem > ref.sisaVolume + 0.0001) {
            throw new Error(
              `Jumlah pesanan untuk "${ref.nm_barang}" (${totalQtyForItem}) melebihi sisa volume TRDPO (${ref.sisaVolume}).`
            );
          }
          aggregatedQty.set(d.trdpoId, totalQtyForItem);
          const lineTotal = qty * ref.harga;
          totalNota += lineTotal;

          resolvedDetails.push({
            trdpoId: ref.trdpoId,
            sshId: null,
            kd_barang: ref.kd_barang,
            nm_barang: ref.nm_barang,
            jumlah: qty,
            harga: ref.harga,
            satuan: ref.satuan,
            total: lineTotal,
          });
        }
      } else if (d.sshId) {
        const refSsh = sshMap.get(d.sshId);
        if (!refSsh) {
          throw new Error("Item SSH tidak ditemukan di Master Standar Harga.");
        }
        const lineTotal = qty * refSsh.harga;
        totalNota += lineTotal;

        resolvedDetails.push({
          trdpoId: null,
          sshId: refSsh.id,
          kd_barang: refSsh.kd_barang,
          nm_barang: refSsh.nm_barang,
          jumlah: qty,
          harga: refSsh.harga,
          satuan: refSsh.satuan,
          total: lineTotal,
        });
      } else {
        throw new Error("Setiap rincian barang harus berasal dari TRDPO atau SSH.");
      }
    }

    if (totalNota > sisaPaguRekening + 0.01) {
      throw new Error(
        `Total Nota Pemesanan (${totalNota}) melebihi sisa pagu rekening belanja (${sisaPaguRekening}).`
      );
    }

    const tujuanVal: TujuanPemesananType =
      input.tujuan === "PEJABAT PENGADAAN"
        ? "PEJABAT PENGADAAN"
        : "PEJABAT PEMBUAT KOMITMEN";
    const dariVal = input.dari?.trim() || input.nm_unit || input.nm_skpd;

    const tgl = new Date(`${input.tgl_pemesanan}T00:00:00.000Z`);
    const noPemesanan =
      input.no_pemesanan?.trim() ||
      (await this.getNextNoPemesanan(input.tahunAnggaran, input.kd_skpd));

    return prisma.$transaction(async (tx) => {
      let headerId = editId;

      if (headerId) {
        await tx.$executeRawUnsafe(
          `UPDATE trhpmesanan_brg
           SET no_pemesanan = $1, no_rup = $2, tgl_pemesanan = $3,
               tujuan = $4::"TujuanPemesanan", dari = $5,
               kd_skpd = $6, nm_skpd = $7,
               kd_unit = $8, nm_unit = $9, keterangan = $10,
               kd_sub_kegiatan = $11, nm_sub_kegiatan = $12,
               kd_rek6 = $13, nm_rek6 = $14, jns_belanja = $15::"JnsBelanjaPemesanan",
               "pptkUserId" = $16, "pptkNama" = $17, "pptkNip" = $18, "updatedAt" = NOW()
           WHERE id = $19`,
          noPemesanan,
          input.no_rup?.trim() || null,
          tgl,
          tujuanVal,
          dariVal,
          input.kd_skpd,
          input.nm_skpd,
          input.kd_unit || null,
          input.nm_unit || null,
          input.keterangan?.trim() || null,
          input.kd_sub_kegiatan,
          input.nm_sub_kegiatan,
          input.kd_rek6,
          input.nm_rek6,
          input.jns_belanja,
          trskpd?.pptkUserId || null,
          trskpd?.pptkNama || null,
          trskpd?.pptkNip || null,
          headerId
        );
        await tx.$executeRawUnsafe(
          `DELETE FROM trdpemesanan_brg WHERE "headerId" = $1`,
          headerId
        );
      } else {
        headerId = randomUUID();
        await tx.$executeRawUnsafe(
          `INSERT INTO trhpmesanan_brg
           (id, "tahunAnggaran", no_pemesanan, no_rup, tgl_pemesanan, tujuan, dari, kd_skpd, nm_skpd, kd_unit, nm_unit,
            keterangan, kd_sub_kegiatan, nm_sub_kegiatan, kd_rek6, nm_rek6, jns_belanja,
            "pptkUserId", "pptkNama", "pptkNip", "createdByUserId", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6::"TujuanPemesanan", $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17::"JnsBelanjaPemesanan", $18, $19, $20, $21, NOW(), NOW())`,
          headerId,
          input.tahunAnggaran,
          noPemesanan,
          input.no_rup?.trim() || null,
          tgl,
          tujuanVal,
          dariVal,
          input.kd_skpd,
          input.nm_skpd,
          input.kd_unit || null,
          input.nm_unit || null,
          input.keterangan?.trim() || null,
          input.kd_sub_kegiatan,
          input.nm_sub_kegiatan,
          input.kd_rek6,
          input.nm_rek6,
          input.jns_belanja,
          trskpd?.pptkUserId || null,
          trskpd?.pptkNama || null,
          trskpd?.pptkNip || null,
          session.userId
        );
      }

      for (const det of resolvedDetails) {
        await tx.$executeRawUnsafe(
          `INSERT INTO trdpemesanan_brg
           (id, "headerId", "tahunAnggaran", no_pemesanan, tgl_pemesanan, kd_skpd, nm_skpd,
            kd_unit, nm_unit, kd_sub_kegiatan, nm_sub_kegiatan, kd_rek6, nm_rek6,
            "trdpoId", "sshId", kd_barang, nm_barang, jumlah, harga, satuan, total, "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, NOW(), NOW())`,
          randomUUID(),
          headerId,
          input.tahunAnggaran,
          noPemesanan,
          tgl,
          input.kd_skpd,
          input.nm_skpd,
          input.kd_unit || null,
          input.nm_unit || null,
          input.kd_sub_kegiatan,
          input.nm_sub_kegiatan,
          input.kd_rek6,
          input.nm_rek6,
          det.trdpoId,
          det.sshId,
          det.kd_barang,
          det.nm_barang,
          det.jumlah,
          det.harga,
          det.satuan,
          det.total
        );
      }

      return { id: headerId, no_pemesanan: noPemesanan };
    });
  },

  async deleteNotaPemesanan(session: SessionPayload, id: string) {
    const existing = await this.getNotaPemesananById(session, id);
    if (Number(existing.status || 0) === 1) {
      throw new Error(
        "Nota pemesanan sudah diorder (status = 1) dan terkunci, tidak dapat dihapus."
      );
    }
    await prisma.$executeRawUnsafe(`DELETE FROM trhpmesanan_brg WHERE id = $1`, id);
  },
};
