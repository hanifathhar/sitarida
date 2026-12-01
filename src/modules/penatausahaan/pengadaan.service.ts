import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import type { SessionPayload } from "@/lib/session";
import {
  isSuperadminUser,
  notaPemesananService,
  type JnsBelanjaType,
  type TujuanPemesananType,
} from "./nota-pemesanan.service";

export function isPaKpaOrPpkRole(session: SessionPayload): boolean {
  const rk = (session.roleKode || "").trim().toLowerCase();
  const rn = (session.roleNama || "").trim().toLowerCase();
  if (
    rk === "7" ||
    rk === "8" ||
    rk === "pa" ||
    rk === "kpa" ||
    rk === "ppk" ||
    /\bpa\b/.test(rn) ||
    /\bkpa\b/.test(rn) ||
    /\bppk\b/.test(rn) ||
    rn.includes("pembuat komitmen")
  ) {
    return true;
  }
  return false;
}

export function isPptkRole(session: SessionPayload): boolean {
  const rk = (session.roleKode || "").trim().toLowerCase();
  const rn = (session.roleNama || "").trim().toLowerCase();
  return rk === "9" || rk === "pptk" || /\bpptk\b/.test(rn);
}

export function isBidangAsetRole(session: SessionPayload): boolean {
  const rk = (session.roleKode || "").trim().toLowerCase();
  const rn = (session.roleNama || "").trim().toLowerCase();
  return rk === "6" || rn.includes("bidang aset") || /\baset\b/.test(rn);
}

export function isPengurusBarangRole(session: SessionPayload): boolean {
  const rk = (session.roleKode || "").trim().toLowerCase();
  const rn = (session.roleNama || "").trim().toLowerCase();
  return rk === "13" || rn.includes("pengurus barang");
}

export function isPenerimaanBarangAuthorized(session: SessionPayload): boolean {
  return (
    isSuperadminUser(session) ||
    isBidangAsetRole(session) ||
    isPengurusBarangRole(session)
  );
}

export function isPengadaanAuthorized(session: SessionPayload): boolean {
  if (isSuperadminUser(session)) return true;
  return (
    isPaKpaOrPpkRole(session) ||
    isPptkRole(session) ||
    isBidangAsetRole(session) ||
    isPengurusBarangRole(session)
  );
}

function getPengadaanTables(jenis: JnsBelanjaType) {
  if (jenis === "PERSEDIAAN") {
    return {
      headerTable: "trhpenerimaan_brg",
      detailTable: "trdpenerimaan_brg",
      prefix: "OP",
    };
  }
  return {
    headerTable: "trhpengadaan_modal",
    detailTable: "trdpengadaan_brg",
    prefix: "BM",
  };
}

export interface PengadaanDetailInput {
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  kd_barang: string;
  nm_barang: string;
  jumlah: number;
  harga: number;
  satuan: string;
}

export interface SavePengadaanInput {
  jenis: JnsBelanjaType;
  no_bukti?: string;
  tgl_bukti: string;
  no_pemesanan?: string | null;
  tgl_pemesanan?: string | null;
  tahunAnggaran: number;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  rekanan: string;
  alamat?: string | null;
  pimpinan?: string | null;
  pejabat?: TujuanPemesananType;
  pejabatUserId?: string | null;
  pejabatNama?: string | null;
  pejabatNip?: string | null;
  details: PengadaanDetailInput[];
}

export const pengadaanService = {
  async getScopeOptions(session: SessionPayload) {
    const scope = await notaPemesananService.getScopeOptions(session);
    return {
      ...scope,
      canTerimaBarang: isPenerimaanBarangAuthorized(session),
    };
  },

  async getPenerimaOptions(kd_skpd?: string) {
    return prisma.msPenerima.findMany({
      where: {
        isActive: true,
        ...(kd_skpd ? { kd_skpd } : {}),
      },
      select: {
        id: true,
        nm_penerima: true,
        bank_penerima: true,
        rek_penerima: true,
        npwp: true,
      },
      orderBy: { nm_penerima: "asc" },
    });
  },

  async getPejabatOptions(opdId: string) {
    const [users, opd] = await Promise.all([
      prisma.user.findMany({
        where: {
          opdId,
          isActive: true,
        },
        include: {
          role: {
            select: {
              kode: true,
              nama: true,
            },
          },
        },
        orderBy: { namaLengkap: "asc" },
      }),
      prisma.opd.findUnique({
        where: { id: opdId },
        select: {
          kepalaNama: true,
          kepalaNip: true,
          kepalaJabatan: true,
        },
      }),
    ]);

    const list = users
      .filter((u) => {
        const rk = (u.role.kode || "").toLowerCase();
        const rn = (u.role.nama || "").toLowerCase();
        return (
          rk === "7" ||
          rn.includes("pa") ||
          rn.includes("kpa") ||
          rn.includes("ppk") ||
          rn.includes("pembuat komitmen") ||
          rn.includes("pengadaan")
        );
      })
      .map((u) => ({
        id: u.id,
        nama: u.namaLengkap,
        nip: u.nip || "",
        jabatan: u.jabatan || u.role.nama,
        roleNama: u.role.nama,
      }));

    if (opd?.kepalaNama) {
      const exists = list.some(
        (p) => p.nama.toLowerCase() === opd.kepalaNama?.toLowerCase()
      );
      if (!exists) {
        list.unshift({
          id: "kepala-opd",
          nama: opd.kepalaNama,
          nip: opd.kepalaNip || "",
          jabatan: opd.kepalaJabatan || "Pengguna Anggaran (Kepala SKPD)",
          roleNama: "PA/KPA",
        });
      }
    }

    return list;
  },

  async getNotaPemesananOptions(
    session: SessionPayload,
    params: {
      tahunAnggaran: number;
      kd_skpd: string;
      jenis: JnsBelanjaType;
      excludeHeaderId?: string;
    }
  ) {
    const isSuperadmin = isSuperadminUser(session);
    const canViewAllOpd = isSuperadmin || isPaKpaOrPpkRole(session);
    const { headerTable } = getPengadaanTables(params.jenis);
    const conditions: string[] = [
      `h."tahunAnggaran" = $1`,
      `h.kd_skpd = $2`,
      `h.jns_belanja::text = $3`,
    ];
    const queryParams: any[] = [params.tahunAnggaran, params.kd_skpd, params.jenis];
    let idx = 4;

    if (!canViewAllOpd) {
      conditions.push(`(h."pptkUserId" = $${idx} OR h."createdByUserId" = $${idx})`);
      queryParams.push(session.userId);
      idx++;
    }

    if (params.excludeHeaderId) {
      conditions.push(`(
        COALESCE(h.status, 0) = 0
        OR EXISTS (
          SELECT 1 FROM ${headerTable} p
          WHERE p.id = $${idx}
            AND p.no_pemesanan = h.no_pemesanan
            AND p."tahunAnggaran" = h."tahunAnggaran"
        )
      )`);
      conditions.push(`NOT EXISTS (
        SELECT 1 FROM ${headerTable} p
        WHERE p.no_pemesanan = h.no_pemesanan
          AND p."tahunAnggaran" = h."tahunAnggaran"
          AND p.id <> $${idx}
      )`);
      queryParams.push(params.excludeHeaderId);
      idx++;
    } else {
      conditions.push(`COALESCE(h.status, 0) = 0`);
      conditions.push(`NOT EXISTS (
        SELECT 1 FROM ${headerTable} p
        WHERE p.no_pemesanan = h.no_pemesanan
          AND p."tahunAnggaran" = h."tahunAnggaran"
      )`);
    }

    const headers = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        no_pemesanan: string;
        tgl_pemesanan: Date;
        tujuan: string;
        kd_sub_kegiatan: string;
        nm_sub_kegiatan: string;
        kd_rek6: string;
        nm_rek6: string;
        keterangan: string | null;
        pptkUserId: string | null;
        total_nilai: unknown;
      }>
    >(
      `SELECT h.id, h.no_pemesanan, h.tgl_pemesanan, h.tujuan::text AS tujuan,
              h.kd_sub_kegiatan, h.nm_sub_kegiatan, h.kd_rek6, h.nm_rek6,
              h.keterangan, h."pptkUserId",
              COALESCE(SUM(d.total), 0) AS total_nilai
       FROM trhpmesanan_brg h
       LEFT JOIN trdpemesanan_brg d ON d."headerId" = h.id
       WHERE ${conditions.join(" AND ")}
       GROUP BY h.id
       ORDER BY h.tgl_pemesanan DESC, h.no_pemesanan DESC`,
      ...queryParams
    );

    return headers.map((h) => ({
      ...h,
      tgl_pemesanan: new Date(h.tgl_pemesanan).toISOString().slice(0, 10),
      total_nilai: Number(h.total_nilai || 0),
      isOrdered: false,
    }));
  },

  async getNextNoBukti(
    jenis: JnsBelanjaType,
    tahunAnggaran: number,
    kd_skpd: string,
    kd_unit?: string | null
  ): Promise<string> {
    const { headerTable, prefix } = getPengadaanTables(jenis);
    const rows = await prisma.$queryRawUnsafe<Array<{ cnt: unknown }>>(
      `SELECT COUNT(*) AS cnt FROM ${headerTable} WHERE "tahunAnggaran" = $1 AND kd_skpd = $2`,
      tahunAnggaran,
      kd_skpd
    );
    const nextNum = Number(rows[0]?.cnt || 0) + 1;
    const pad = String(nextNum).padStart(6, "0");
    const unitKode = kd_unit?.trim() || kd_skpd;
    return `020/${pad}/${unitKode}/${prefix}/${tahunAnggaran}`;
  },

  async listPengadaan(
    session: SessionPayload,
    params: {
      jenis: JnsBelanjaType;
      tahunAnggaran: number;
      kd_skpd?: string;
      kd_unit?: string;
      search?: string;
    }
  ) {
    const { headerTable, detailTable } = getPengadaanTables(params.jenis);
    const isSuperadmin = isSuperadminUser(session);
    const isCrossOpd = isSuperadmin || Boolean(session.isCrossOpd);
    const canViewAllOpd =
      isCrossOpd ||
      isPaKpaOrPpkRole(session) ||
      isBidangAsetRole(session) ||
      isPengurusBarangRole(session);
    const conditions: string[] = [`h."tahunAnggaran" = $1`];
    const queryParams: any[] = [params.tahunAnggaran];
    let idx = 2;

    if (!isCrossOpd) {
      if (session.opdKode) {
        conditions.push(`h.kd_skpd = $${idx++}`);
        queryParams.push(session.opdKode);
      } else if (params.kd_skpd) {
        conditions.push(`h.kd_skpd = $${idx++}`);
        queryParams.push(params.kd_skpd);
      }
      if (!canViewAllOpd) {
        conditions.push(`(h."pptkUserId" = $${idx} OR h."createdByUserId" = $${idx})`);
        queryParams.push(session.userId);
        idx++;
      }
    } else if (params.kd_skpd) {
      conditions.push(`h.kd_skpd = $${idx++}`);
      queryParams.push(params.kd_skpd);
    }

    if (params.kd_unit) {
      conditions.push(`h.kd_unit = $${idx++}`);
      queryParams.push(params.kd_unit);
    }

    if (params.search?.trim()) {
      const q = `%${params.search.trim()}%`;
      conditions.push(
        `(h.no_bukti ILIKE $${idx} OR COALESCE(h.no_pemesanan, '') ILIKE $${idx} OR h.rekanan ILIKE $${idx} OR COALESCE(h.keterangan, '') ILIKE $${idx})`
      );
      queryParams.push(q);
      idx++;
    }

    const rows = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        tahunAnggaran: number;
        no_bukti: string;
        tgl_bukti: Date;
        no_pemesanan: string | null;
        tgl_pemesanan: Date | null;
        kd_skpd: string;
        nm_skpd: string;
        kd_unit: string | null;
        nm_unit: string | null;
        keterangan: string | null;
        rekanan: string;
        alamat: string | null;
        pimpinan: string | null;
        pejabat: string;
        verif: boolean;
        no_bap: string | null;
        tgl_bap: Date | null;
        terima: number;
        bayar: number;
        jumlah_item: unknown;
        total_nilai: unknown;
      }>
    >(
      `SELECT h.id, h."tahunAnggaran", h.no_bukti, h.tgl_bukti,
              h.no_pemesanan, h.tgl_pemesanan,
              h.kd_skpd, h.nm_skpd, h.kd_unit, h.nm_unit, h.keterangan,
              h.rekanan, h.alamat, h.pimpinan, h.pejabat::text AS pejabat, h.verif,
              h.no_bap, h.tgl_bap, COALESCE(h.terima, 0) AS terima, COALESCE(h.bayar, 0) AS bayar,
              COUNT(d.id) AS jumlah_item,
              COALESCE(SUM(d.total), 0) AS total_nilai
       FROM ${headerTable} h
       LEFT JOIN ${detailTable} d ON d."headerId" = h.id
       WHERE ${conditions.join(" AND ")}
       GROUP BY h.id
       ORDER BY h.tgl_bukti DESC, h.no_bukti DESC`,
      ...queryParams
    );

    return rows.map((r) => ({
      ...r,
      tgl_bukti: new Date(r.tgl_bukti).toISOString().slice(0, 10),
      tgl_pemesanan: r.tgl_pemesanan
        ? new Date(r.tgl_pemesanan).toISOString().slice(0, 10)
        : null,
      tgl_bap: r.tgl_bap ? new Date(r.tgl_bap).toISOString().slice(0, 10) : null,
      terima: Number(r.terima || 0),
      bayar: Number(r.bayar || 0),
      jumlah_item: Number(r.jumlah_item || 0),
      total_nilai: Number(r.total_nilai || 0),
    }));
  },

  async getPengadaanById(
    session: SessionPayload,
    jenis: JnsBelanjaType,
    id: string
  ) {
    const { headerTable, detailTable } = getPengadaanTables(jenis);
    const headers = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        tahunAnggaran: number;
        no_bukti: string;
        tgl_bukti: Date;
        no_pemesanan: string | null;
        tgl_pemesanan: Date | null;
        kd_skpd: string;
        nm_skpd: string;
        kd_unit: string | null;
        nm_unit: string | null;
        keterangan: string | null;
        rekanan: string;
        alamat: string | null;
        pimpinan: string | null;
        pejabat: string;
        pejabatUserId: string | null;
        pejabatNama: string | null;
        pejabatNip: string | null;
        verif: boolean;
        no_bap: string | null;
        tgl_bap: Date | null;
        terima: number;
        bayar: number;
        pptkUserId: string | null;
        createdByUserId: string | null;
      }>
    >(
      `SELECT id, "tahunAnggaran", no_bukti, tgl_bukti,
              no_pemesanan, tgl_pemesanan,
              kd_skpd, nm_skpd, kd_unit, nm_unit, keterangan,
              rekanan, alamat, pimpinan, pejabat::text AS pejabat,
              "pejabatUserId", "pejabatNama", "pejabatNip", verif,
              no_bap, tgl_bap, COALESCE(terima, 0) AS terima, COALESCE(bayar, 0) AS bayar,
              "pptkUserId", "createdByUserId"
       FROM ${headerTable}
       WHERE id = $1`,
      id
    );

    const header = headers[0];
    if (!header) {
      throw new Error("Dokumen pengadaan tidak ditemukan.");
    }

    const isCrossOpd = isSuperadminUser(session) || Boolean(session.isCrossOpd);
    if (!isCrossOpd) {
      if (session.opdKode && header.kd_skpd !== session.opdKode) {
        throw new Error("Akses ditolak ke dokumen OPD lain.");
      }
      if (
        !isPaKpaOrPpkRole(session) &&
        !isBidangAsetRole(session) &&
        !isPengurusBarangRole(session) &&
        header.pptkUserId !== session.userId &&
        header.createdByUserId !== session.userId
      ) {
        throw new Error("Akses ditolak. Dokumen pengadaan bukan penugasan PPTK Anda.");
      }
    }

    const details = await prisma.$queryRawUnsafe<
      Array<{
        id: string;
        kd_sub_kegiatan: string;
        nm_sub_kegiatan: string;
        kd_rek6: string;
        nm_rek6: string;
        kd_barang: string;
        nm_barang: string;
        jumlah: unknown;
        harga: unknown;
        total: unknown;
        satuan: string;
      }>
    >(
      `SELECT id, kd_sub_kegiatan, nm_sub_kegiatan, kd_rek6, nm_rek6,
              kd_barang, nm_barang, jumlah, harga, total, satuan
       FROM ${detailTable}
       WHERE "headerId" = $1
       ORDER BY kd_barang ASC, nm_barang ASC`,
      id
    );

    return {
      ...header,
      tgl_bukti: new Date(header.tgl_bukti).toISOString().slice(0, 10),
      tgl_pemesanan: header.tgl_pemesanan
        ? new Date(header.tgl_pemesanan).toISOString().slice(0, 10)
        : null,
      tgl_bap: header.tgl_bap
        ? new Date(header.tgl_bap).toISOString().slice(0, 10)
        : null,
      terima: Number(header.terima || 0),
      bayar: Number(header.bayar || 0),
      details: details.map((d) => ({
        ...d,
        jumlah: Number(d.jumlah || 0),
        harga: Number(d.harga || 0),
        total: Number(d.total || 0),
      })),
    };
  },

  async savePengadaan(
    session: SessionPayload,
    input: SavePengadaanInput,
    editId?: string
  ) {
    const { headerTable, detailTable } = getPengadaanTables(input.jenis);

    if (editId) {
      const existing = await this.getPengadaanById(session, input.jenis, editId);
      if (Number(existing.terima || 0) === 1) {
        throw new Error(
          "Dokumen pengadaan sudah diterima (terima = 1) dan terkunci, tidak dapat diubah."
        );
      }
    }

    if (!input.kd_skpd || !input.rekanan?.trim()) {
      throw new Error("SKPD dan Nama Rekanan wajib diisi.");
    }
    if (!input.details || input.details.length === 0) {
      throw new Error("Minimal harus ada 1 rincian barang pengadaan.");
    }

    for (const d of input.details) {
      if (Number(d.jumlah || 0) <= 0 || Number(d.harga || 0) < 0) {
        throw new Error(`Jumlah untuk "${d.nm_barang}" harus lebih dari 0.`);
      }
    }

    const pejabatVal: TujuanPemesananType =
      input.pejabat === "PEJABAT PENGADAAN"
        ? "PEJABAT PENGADAAN"
        : "PEJABAT PEMBUAT KOMITMEN";

    const tglBukti = new Date(`${input.tgl_bukti}T00:00:00.000Z`);
    const tglPemesanan = input.tgl_pemesanan
      ? new Date(`${input.tgl_pemesanan}T00:00:00.000Z`)
      : null;

    const noBukti =
      input.no_bukti?.trim() ||
      (await this.getNextNoBukti(
        input.jenis,
        input.tahunAnggaran,
        input.kd_skpd,
        input.kd_unit
      ));

    let pptkUserId: string | null = session.userId;
    if (input.no_pemesanan) {
      const notaRows = await prisma.$queryRawUnsafe<Array<{ pptkUserId: string | null }>>(
        `SELECT "pptkUserId" FROM trhpmesanan_brg WHERE no_pemesanan = $1 LIMIT 1`,
        input.no_pemesanan
      );
      if (notaRows[0]?.pptkUserId) {
        pptkUserId = notaRows[0].pptkUserId;
      }
    }

    const newNoPemesanan = input.no_pemesanan?.trim() || null;

    return prisma.$transaction(async (tx) => {
      let headerId = editId;
      let previousNoPemesanan: string | null = null;

      if (headerId) {
        const prevRows = await tx.$queryRawUnsafe<
          Array<{ no_pemesanan: string | null }>
        >(`SELECT no_pemesanan FROM ${headerTable} WHERE id = $1 LIMIT 1`, headerId);
        previousNoPemesanan = prevRows[0]?.no_pemesanan?.trim() || null;

        await tx.$executeRawUnsafe(
          `UPDATE ${headerTable}
           SET no_bukti = $1, tgl_bukti = $2, no_pemesanan = $3, tgl_pemesanan = $4,
               kd_skpd = $5, nm_skpd = $6, kd_unit = $7, nm_unit = $8,
               keterangan = $9, rekanan = $10, alamat = $11, pimpinan = $12,
               pejabat = $13::"TujuanPemesanan",
               "pejabatUserId" = $14, "pejabatNama" = $15, "pejabatNip" = $16,
               "updatedAt" = NOW()
           WHERE id = $17`,
          noBukti,
          tglBukti,
          newNoPemesanan,
          tglPemesanan,
          input.kd_skpd,
          input.nm_skpd,
          input.kd_unit || null,
          input.nm_unit || null,
          input.keterangan?.trim() || null,
          input.rekanan.trim(),
          input.alamat?.trim() || null,
          input.pimpinan?.trim() || null,
          pejabatVal,
          input.pejabatUserId || null,
          input.pejabatNama?.trim() || null,
          input.pejabatNip?.trim() || null,
          headerId
        );
        await tx.$executeRawUnsafe(
          `DELETE FROM ${detailTable} WHERE "headerId" = $1`,
          headerId
        );
      } else {
        headerId = randomUUID();
        await tx.$executeRawUnsafe(
          `INSERT INTO ${headerTable}
           (id, "tahunAnggaran", no_bukti, tgl_bukti, no_pemesanan, tgl_pemesanan,
            kd_skpd, nm_skpd, kd_unit, nm_unit, keterangan, rekanan, alamat, pimpinan,
            pejabat, "pejabatUserId", "pejabatNama", "pejabatNip",
            verif, "pptkUserId", "createdByUserId", "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::"TujuanPemesanan", $16, $17, $18, false, $19, $20, NOW(), NOW())`,
          headerId,
          input.tahunAnggaran,
          noBukti,
          tglBukti,
          newNoPemesanan,
          tglPemesanan,
          input.kd_skpd,
          input.nm_skpd,
          input.kd_unit || null,
          input.nm_unit || null,
          input.keterangan?.trim() || null,
          input.rekanan.trim(),
          input.alamat?.trim() || null,
          input.pimpinan?.trim() || null,
          pejabatVal,
          input.pejabatUserId || null,
          input.pejabatNama?.trim() || null,
          input.pejabatNip?.trim() || null,
          pptkUserId,
          session.userId
        );
      }

      if (previousNoPemesanan && previousNoPemesanan !== newNoPemesanan) {
        await tx.$executeRawUnsafe(
          `UPDATE trhpmesanan_brg h
           SET status = 0, "updatedAt" = NOW()
           WHERE h.no_pemesanan = $1
             AND h."tahunAnggaran" = $2
             AND NOT EXISTS (
               SELECT 1 FROM trhpenerimaan_brg p
               WHERE p.no_pemesanan = h.no_pemesanan AND p."tahunAnggaran" = h."tahunAnggaran"
             )
             AND NOT EXISTS (
               SELECT 1 FROM trhpengadaan_modal m
               WHERE m.no_pemesanan = h.no_pemesanan AND m."tahunAnggaran" = h."tahunAnggaran"
             )`,
          previousNoPemesanan,
          input.tahunAnggaran
        );
      }

      if (newNoPemesanan) {
        await tx.$executeRawUnsafe(
          `UPDATE trhpmesanan_brg
           SET status = 1, "updatedAt" = NOW()
           WHERE no_pemesanan = $1 AND "tahunAnggaran" = $2`,
          newNoPemesanan,
          input.tahunAnggaran
        );
      }

      for (const d of input.details) {
        const jumlah = Number(d.jumlah || 0);
        const harga = Number(d.harga || 0);
        const total = jumlah * harga;

        await tx.$executeRawUnsafe(
          `INSERT INTO ${detailTable}
           (id, "headerId", "tahunAnggaran", no_bukti, tgl_bukti,
            kd_skpd, nm_skpd, kd_unit, nm_unit,
            kd_sub_kegiatan, nm_sub_kegiatan, kd_rek6, nm_rek6,
            kd_barang, nm_barang, jumlah, harga, total, satuan, "createdAt", "updatedAt")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, NOW(), NOW())`,
          randomUUID(),
          headerId,
          input.tahunAnggaran,
          noBukti,
          tglBukti,
          input.kd_skpd,
          input.nm_skpd,
          input.kd_unit || null,
          input.nm_unit || null,
          d.kd_sub_kegiatan,
          d.nm_sub_kegiatan,
          d.kd_rek6,
          d.nm_rek6,
          d.kd_barang,
          d.nm_barang,
          jumlah,
          harga,
          total,
          d.satuan
        );
      }

      return { id: headerId, no_bukti: noBukti };
    });
  },

  async toggleVerif(
    session: SessionPayload,
    jenis: JnsBelanjaType,
    id: string,
    verif: boolean
  ) {
    await this.getPengadaanById(session, jenis, id);
    const { headerTable } = getPengadaanTables(jenis);
    await prisma.$executeRawUnsafe(
      `UPDATE ${headerTable} SET verif = $1, "updatedAt" = NOW() WHERE id = $2`,
      verif,
      id
    );
  },

  async terimaBarang(
    session: SessionPayload,
    jenis: JnsBelanjaType,
    id: string,
    input: { no_bap: string; tgl_bap: string }
  ) {
    if (!isPenerimaanBarangAuthorized(session)) {
      throw new Error(
        "Akses ditolak. Status penerimaan barang hanya dapat diakses oleh Superadmin, Bidang Aset, atau Pengurus Barang."
      );
    }
    const noBap = input.no_bap?.trim();
    const tglBapStr = input.tgl_bap?.trim();
    if (!noBap || !tglBapStr) {
      throw new Error("No. BAP dan Tanggal BAP wajib diisi.");
    }
    const tglBap = new Date(`${tglBapStr}T00:00:00.000Z`);
    if (Number.isNaN(tglBap.getTime())) {
      throw new Error("Format Tanggal BAP tidak valid.");
    }

    await this.getPengadaanById(session, jenis, id);
    const { headerTable } = getPengadaanTables(jenis);
    await prisma.$executeRawUnsafe(
      `UPDATE ${headerTable}
       SET no_bap = $1, tgl_bap = $2, terima = 1, "updatedAt" = NOW()
       WHERE id = $3`,
      noBap,
      tglBap,
      id
    );
  },

  async batalTerimaBarang(
    session: SessionPayload,
    jenis: JnsBelanjaType,
    id: string
  ) {
    if (!isPenerimaanBarangAuthorized(session)) {
      throw new Error(
        "Akses ditolak. Pembatalan penerimaan barang hanya dapat diakses oleh Superadmin, Bidang Aset, atau Pengurus Barang."
      );
    }
    const existing = await this.getPengadaanById(session, jenis, id);
    if (Number(existing.bayar || 0) === 1) {
      throw new Error(
        "Dokumen pengadaan sudah dibayar (bayar = 1) sehingga penerimaan barang terkunci dan tidak dapat dibatalkan."
      );
    }
    const { headerTable } = getPengadaanTables(jenis);
    await prisma.$executeRawUnsafe(
      `UPDATE ${headerTable}
       SET no_bap = NULL, tgl_bap = NULL, terima = 0, "updatedAt" = NOW()
       WHERE id = $1`,
      id
    );
  },

  async deletePengadaan(
    session: SessionPayload,
    jenis: JnsBelanjaType,
    id: string
  ) {
    const existing = await this.getPengadaanById(session, jenis, id);
    if (Number(existing.terima || 0) === 1) {
      throw new Error(
        "Dokumen pengadaan sudah diterima (terima = 1) dan terkunci, tidak dapat dihapus."
      );
    }
    const { headerTable } = getPengadaanTables(jenis);
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`DELETE FROM ${headerTable} WHERE id = $1`, id);
      if (existing.no_pemesanan) {
        await tx.$executeRawUnsafe(
          `UPDATE trhpmesanan_brg h
           SET status = 0, "updatedAt" = NOW()
           WHERE h.no_pemesanan = $1
             AND h."tahunAnggaran" = $2
             AND NOT EXISTS (
               SELECT 1 FROM trhpenerimaan_brg p
               WHERE p.no_pemesanan = h.no_pemesanan AND p."tahunAnggaran" = h."tahunAnggaran"
             )
             AND NOT EXISTS (
               SELECT 1 FROM trhpengadaan_modal m
               WHERE m.no_pemesanan = h.no_pemesanan AND m."tahunAnggaran" = h."tahunAnggaran"
             )`,
          existing.no_pemesanan,
          existing.tahunAnggaran
        );
      }
    });
  },
};
