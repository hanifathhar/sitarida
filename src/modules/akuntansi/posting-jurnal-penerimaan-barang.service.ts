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

export async function listSumberJurnalPenerimaanBarang(
  params: ListSumberParams
): Promise<SumberJurnalItem[]> {
  const { tahunAnggaran, kd_skpd, kd_unit, startDate, endDate } = params;

  const conditions: string[] = [
    `h."tahunAnggaran" = $1`,
    `h.kd_skpd = $2`,
  ];
  const queryParams: any[] = [tahunAnggaran, kd_skpd];
  let idx = 3;

  if (kd_unit) {
    conditions.push(`h.kd_unit = $${idx++}`);
    queryParams.push(kd_unit);
  }
  if (startDate) {
    conditions.push(`h.tgl_bukti >= $${idx++}`);
    queryParams.push(new Date(`${startDate}T00:00:00.000Z`));
  }
  if (endDate) {
    conditions.push(`h.tgl_bukti <= $${idx++}`);
    queryParams.push(new Date(`${endDate}T23:59:59.999Z`));
  }

  const rows = await prisma.$queryRawUnsafe<
    Array<{
      id: string;
      no_bukti: string;
      tgl_bukti: Date;
      kd_skpd: string;
      nm_skpd: string;
      kd_unit: string | null;
      nm_unit: string | null;
      keterangan: string | null;
      rekanan: string;
      terima: number;
      bayar: number;
      no_bap: string | null;
      first_rek: string | null;
      rek_count: unknown;
      total_nilai: unknown;
      is_posted: boolean;
    }>
  >(
    `SELECT h.id, h.no_bukti, h.tgl_bukti, h.kd_skpd, h.nm_skpd,
            h.kd_unit, h.nm_unit, h.keterangan, h.rekanan,
            COALESCE(h.terima, 0) AS terima,
            COALESCE(h.bayar, 0) AS bayar,
            h.no_bap,
            MIN(RTRIM(d.kd_rek6) || ' - ' || d.nm_rek6) AS first_rek,
            COUNT(DISTINCT d.kd_rek6) AS rek_count,
            COALESCE(SUM(d.total), 0) AS total_nilai,
            EXISTS (
              SELECT 1 FROM trhmaping m
              WHERE m.no_voucher = RTRIM(h.no_bukti) || '/12'
                AND m."tahunAnggaran" = h."tahunAnggaran"
            ) AS is_posted
     FROM trhpenerimaan_brg h
     LEFT JOIN trdpenerimaan_brg d ON d."headerId" = h.id
     WHERE ${conditions.join(" AND ")}
     GROUP BY h.id
     ORDER BY h.tgl_bukti DESC, h.no_bukti DESC`,
    ...queryParams
  );

  return rows.map((r) => {
    const rekCount = Number(r.rek_count || 0);
    const rekText = r.first_rek
      ? `${r.first_rek}${rekCount > 1 ? ` (+${rekCount - 1})` : ""}`
      : "-";
    const uraianParts = [r.rekanan];
    if (r.no_bap) uraianParts.push(`BAP: ${r.no_bap}`);
    if (r.keterangan) uraianParts.push(r.keterangan);

    return {
      id: r.id,
      nomor: r.no_bukti,
      tanggal: new Date(r.tgl_bukti).toISOString().split("T")[0],
      kd_skpd: r.kd_skpd,
      nm_skpd: r.nm_skpd,
      kd_unit: r.kd_unit || null,
      nm_unit: r.nm_unit || null,
      uraian: uraianParts.join(" • "),
      rekening: rekText,
      jenisLabel: "Persediaan",
      nilai: Number(r.total_nilai || 0),
      statusSumber: Number(r.terima || 0) === 1 ? "DITERIMA" : "BELUM DITERIMA",
      statusPosting: r.is_posted ? "SUDAH" : "BELUM",
    };
  });
}

export async function postJurnalPenerimaanBarang(
  session: SessionPayload,
  ids: string[]
) {
  if (!isAkuntansiAuthorized(session, "penerimaan-barang")) {
    throw new Error("Akses ditolak untuk Posting Jurnal Penerimaan Barang.");
  }

  const cleanIds = sanitizeIds(ids);
  if (cleanIds.length === 0) {
    throw new Error("Pilih minimal satu data penerimaan barang untuk diposting.");
  }

  const restrictedSkpd = await getRestrictedSkpd(session);

  return prisma.$transaction(async (tx) => {
    const conditions: string[] = [`id = ANY($1::text[])`];
    const queryParams: any[] = [cleanIds];
    if (restrictedSkpd) {
      conditions.push(`kd_skpd = $2`);
      queryParams.push(restrictedSkpd);
    }

    const rows = await tx.$queryRawUnsafe<
      Array<{
        id: string;
        tahunAnggaran: number;
        no_bukti: string;
        tgl_bukti: Date;
        kd_skpd: string;
        nm_skpd: string;
        kd_unit: string | null;
        nm_unit: string | null;
        keterangan: string | null;
        rekanan: string;
        no_bap: string | null;
      }>
    >(
      `SELECT id, "tahunAnggaran", no_bukti, tgl_bukti, kd_skpd, nm_skpd,
              kd_unit, nm_unit, keterangan, rekanan, no_bap
       FROM trhpenerimaan_brg
       WHERE ${conditions.join(" AND ")}
       ORDER BY tgl_bukti ASC, no_bukti ASC`,
      ...queryParams
    );

    if (rows.length === 0) {
      throw new Error("Data penerimaan barang tidak ditemukan.");
    }

    const rowVouchers = rows.map((r) => `${r.no_bukti.trim()}/12`);
    const existingPosted = await tx.trhmaping.findMany({
      where: { no_voucher: { in: rowVouchers } },
      select: { no_voucher: true },
    });
    const postedSet = new Set(existingPosted.map((e) => e.no_voucher));
    const unpostedRows = rows.filter(
      (r) => !postedSet.has(`${r.no_bukti.trim()}/12`)
    );

    if (unpostedRows.length === 0) {
      throw new Error(
        "Semua data penerimaan barang yang dipilih sudah berstatus posting."
      );
    }

    let postedCount = 0;

    for (const row of unpostedRows) {
      const noBuktiTrim = row.no_bukti.trim();
      const groupedDetails = await tx.$queryRawUnsafe<
        Array<{
          kd_sub_kegiatan: string;
          nm_sub_kegiatan: string;
          kd_rek6: string;
          nm_rek6: string;
          nilai: unknown;
          map_lo: string | null;
          nm_lo: string | null;
          map_aset: string | null;
          nm_aset: string | null;
          map_utang: string | null;
          nm_utang: string | null;
        }>
      >(
        `SELECT a.kd_sub_kegiatan,
                a.nm_sub_kegiatan,
                RTRIM(a.kd_rek6) AS kd_rek6,
                a.nm_rek6,
                SUM(a.total) AS nilai,
                e.map_lo,
                g.nm_rek6 AS nm_lo,
                e.map_aset,
                i.nm_rek6 AS nm_aset,
                e.map_utang,
                h.nm_rek6 AS nm_utang
         FROM trdpenerimaan_brg a
         LEFT JOIN ms_rek6 e ON RTRIM(a.kd_rek6) = RTRIM(e.kd_rek6)
         LEFT JOIN ms_rek6 g ON RTRIM(e.map_lo) = RTRIM(g.kd_rek6)
         LEFT JOIN ms_rek6 h ON RTRIM(e.map_utang) = RTRIM(h.kd_rek6)
         LEFT JOIN ms_rek6 i ON RTRIM(e.map_aset) = RTRIM(i.kd_rek6)
         WHERE a."headerId" = $1
         GROUP BY a.kd_sub_kegiatan, a.nm_sub_kegiatan, RTRIM(a.kd_rek6), a.nm_rek6,
                  e.map_lo, g.nm_rek6, e.map_aset, i.nm_rek6, e.map_utang, h.nm_rek6
         ORDER BY a.kd_sub_kegiatan ASC, RTRIM(a.kd_rek6) ASC`,
        row.id
      );

      if (groupedDetails.length === 0) {
        throw new Error(
          `Rincian penerimaan barang (trdpenerimaan_brg) untuk bukti ${row.no_bukti} tidak ditemukan.`
        );
      }

      const noVoucher = `${noBuktiTrim}/12`;
      const keterangan =
        row.keterangan?.trim() ||
        `Penerimaan Barang ${row.rekanan}${row.no_bap ? ` (BAP: ${row.no_bap})` : ""}`;
      const unitInfo = await resolveUnitInfo(tx, row);

      const detailLines: Array<{
        tahunAnggaran: number;
        no_voucher: string;
        tgl_voucher: Date;
        kd_skpd: string;
        nm_skpd: string;
        kd_unit: string | null;
        nm_unit: string | null;
        keterangan: string;
        kdsub_kegiatan: string;
        nm_sub_kegiatan: string;
        kd_rek6: string;
        nm_rek6: string;
        rk: "D" | "K";
        debet: number;
        kredit: number;
        jns_transaksi: string;
        tabel: string;
      }> = [];

      for (const d of groupedDetails) {
        const nilai = Number(d.nilai || 0);
        if (nilai <= 0) continue;

        const rekPersediaan = d.map_aset?.trim();
        const nmPersediaan = d.nm_aset?.trim();
        const rekUtang = d.map_utang?.trim();
        const nmUtang = d.nm_utang?.trim();

        if (!rekPersediaan || !nmPersediaan) {
          throw new Error(
            `Mapping rekening persediaan (map_aset) untuk ${d.kd_rek6} (${d.nm_rek6}) belum lengkap di Master Rekening.`
          );
        }
        if (!rekUtang || !nmUtang) {
          throw new Error(
            `Mapping rekening utang (map_utang) untuk ${d.kd_rek6} (${d.nm_rek6}) belum lengkap di Master Rekening.`
          );
        }

        detailLines.push(
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: row.tgl_bukti,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: d.kd_sub_kegiatan || "",
            nm_sub_kegiatan: d.nm_sub_kegiatan || "",
            kd_rek6: rekPersediaan,
            nm_rek6: nmPersediaan,
            rk: "D",
            debet: nilai,
            kredit: 0,
            jns_transaksi: "PENERIMAAN BARANG",
            tabel: "12",
          },
          {
            tahunAnggaran: row.tahunAnggaran,
            no_voucher: noVoucher,
            tgl_voucher: row.tgl_bukti,
            kd_skpd: row.kd_skpd,
            nm_skpd: row.nm_skpd,
            kd_unit: unitInfo.kd_unit,
            nm_unit: unitInfo.nm_unit,
            keterangan,
            kdsub_kegiatan: d.kd_sub_kegiatan || "",
            nm_sub_kegiatan: d.nm_sub_kegiatan || "",
            kd_rek6: rekUtang,
            nm_rek6: nmUtang,
            rk: "K",
            debet: 0,
            kredit: nilai,
            jns_transaksi: "PENERIMAAN BARANG",
            tabel: "12",
          }
        );
      }

      if (detailLines.length === 0) {
        throw new Error(
          `Total nilai rincian penerimaan barang untuk bukti ${row.no_bukti} bernilai 0.`
        );
      }

      const totalDebet = detailLines.reduce((s, l) => s + l.debet, 0);
      const totalKredit = detailLines.reduce((s, l) => s + l.kredit, 0);

      await tx.trhmaping.deleteMany({
        where: { no_voucher: noVoucher },
      });

      await tx.trhmaping.create({
        data: {
          tahunAnggaran: row.tahunAnggaran,
          no_voucher: noVoucher,
          tgl_voucher: row.tgl_bukti,
          kd_skpd: row.kd_skpd,
          nm_skpd: row.nm_skpd,
          kd_unit: unitInfo.kd_unit,
          nm_unit: unitInfo.nm_unit,
          keterangan,
          total_debet: totalDebet,
          total_kredit: totalKredit,
          jns_transaksi: "PENERIMAAN BARANG",
          tabel: "12",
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

export async function unpostJurnalPenerimaanBarang(
  session: SessionPayload,
  ids: string[]
) {
  if (!isAkuntansiAuthorized(session, "penerimaan-barang")) {
    throw new Error("Akses ditolak untuk Batal Posting Jurnal Penerimaan Barang.");
  }

  const cleanIds = sanitizeIds(ids);
  if (cleanIds.length === 0) {
    throw new Error(
      "Pilih minimal satu data penerimaan barang untuk dibatalkan postingnya."
    );
  }

  const restrictedSkpd = await getRestrictedSkpd(session);

  return prisma.$transaction(async (tx) => {
    const conditions: string[] = [`id = ANY($1::text[])`];
    const queryParams: any[] = [cleanIds];
    if (restrictedSkpd) {
      conditions.push(`kd_skpd = $2`);
      queryParams.push(restrictedSkpd);
    }

    const rows = await tx.$queryRawUnsafe<
      Array<{ id: string; no_bukti: string }>
    >(
      `SELECT id, no_bukti FROM trhpenerimaan_brg WHERE ${conditions.join(" AND ")}`,
      ...queryParams
    );

    if (rows.length === 0) {
      throw new Error("Data penerimaan barang tidak ditemukan.");
    }

    const noVouchers = rows.map((r) => `${r.no_bukti.trim()}/12`);
    const deleted = await tx.trhmaping.deleteMany({
      where: { no_voucher: { in: noVouchers } },
    });

    if (deleted.count === 0) {
      throw new Error(
        "Tidak ada data penerimaan barang berstatus sudah posting yang dipilih."
      );
    }

    return { unpostedCount: deleted.count };
  });
}
