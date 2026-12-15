// Helper builder untuk Lampiran I, II, IV, dan V Perda APBD sesuai contoh folder PERDA

export interface PerdaOpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  kd_urusan?: string | null;
  nm_urusan?: string | null;
}

export interface PerdaDrkaRow {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  kd_program: string;
  nm_program: string;
  kd_kegiatan: string;
  nm_kegiatan: string;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
  nilai_ubah: number;
}

export interface PerdaUrusanItem {
  kd_urusan1: string;
  nm_urusan1: string;
  kd_urusan2: string;
  nm_urusan2: string;
}

export type TahapAnggaran = "PENYUSUNAN" | "PERUBAHAN";

export function getDrkaNilai(r: Pick<PerdaDrkaRow, "nilai" | "nilai_ubah">, tahap: TahapAnggaran): number {
  if (tahap === "PENYUSUNAN") {
    return Number(r.nilai) || 0;
  }
  return r.nilai_ubah !== null && r.nilai_ubah !== undefined
    ? Number(r.nilai_ubah) || 0
    : Number(r.nilai) || 0;
}

export function formatAngkaPerda(val: number): string {
  const num = Number(val) || 0;
  const absFormatted = Math.abs(num).toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `(${absFormatted})` : absFormatted;
}

export function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const DEFAULT_URUSAN1_NAMES: Record<string, string> = {
  "1": "URUSAN PEMERINTAHAN WAJIB YANG BERKAITAN DENGAN PELAYANAN DASAR",
  "2": "URUSAN PEMERINTAHAN WAJIB YANG TIDAK BERKAITAN DENGAN PELAYANAN DASAR",
  "3": "URUSAN PEMERINTAHAN PILIHAN",
  "4": "UNSUR PENUNJANG",
  "5": "UNSUR PENDUKUNG",
  "6": "UNSUR PENGAWASAN",
  "7": "UNSUR KEWILAYAHAN",
  "8": "UNSUR PEMERINTAHAN UMUM",
};

const DEFAULT_URUSAN2_NAMES: Record<string, string> = {
  "1.01": "Pendidikan",
  "1.02": "Kesehatan",
  "1.03": "Pekerjaan Umum dan Penataan Ruang",
  "1.04": "Perumahan Rakyat dan Kawasan Permukiman",
  "1.05": "Ketenteraman dan Ketertiban Umum serta Perlindungan Masyarakat",
  "1.06": "Sosial",
  "2.07": "Tenaga Kerja",
  "2.08": "Pemberdayaan Perempuan dan Perlindungan Anak",
  "2.09": "Pangan",
  "2.10": "Pertanahan",
  "2.11": "Lingkungan Hidup",
  "2.12": "Administrasi Kependudukan dan Pencatatan Sipil",
  "2.13": "Pemberdayaan Masyarakat dan Desa",
  "2.14": "Pengendalian Penduduk dan Keluarga Berencana",
  "2.15": "Perhubungan",
  "2.16": "Komunikasi dan Informatika",
  "2.17": "Koperasi, Usaha Kecil dan Menengah",
  "2.18": "Penanaman Modal",
  "2.19": "Kepemudaan dan Olahraga",
  "2.20": "Statistik",
  "2.21": "Persandian",
  "2.22": "Kebudayaan",
  "2.23": "Perpustakaan",
  "2.24": "Kearsipan",
  "3.25": "Kelautan dan Perikanan",
  "3.26": "Pariwisata",
  "3.27": "Pertanian",
  "3.28": "Kehutanan",
  "3.29": "Energi dan Sumber Daya Mineral",
  "3.30": "Perdagangan",
  "3.31": "Perindustrian",
  "3.32": "Transmigrasi",
  "4.01": "Sekretariat Daerah",
  "4.02": "Sekretariat DPRD",
  "5.01": "Perencanaan",
  "5.02": "Keuangan",
  "5.03": "Kepegawaian",
  "5.04": "Pendidikan dan Pelatihan",
  "5.05": "Penelitian dan Pengembangan",
  "6.01": "Inspektorat",
  "7.01": "Kecamatan",
  "8.01": "Kesatuan Bangsa dan Politik",
};

function buildUrusanLookup(urusanList: PerdaUrusanItem[]) {
  const u1Map = new Map<string, string>(Object.entries(DEFAULT_URUSAN1_NAMES));
  const u2Map = new Map<string, string>(Object.entries(DEFAULT_URUSAN2_NAMES));

  for (const u of urusanList) {
    if (u.kd_urusan1 && u.nm_urusan1) u1Map.set(u.kd_urusan1.trim(), u.nm_urusan1.trim());
    if (u.kd_urusan2 && u.nm_urusan2) u2Map.set(u.kd_urusan2.trim(), u.nm_urusan2.trim());
  }

  return { u1Map, u2Map };
}

function resolveBidangUrusan(
  row: { kd_skpd: string; kd_sub_kegiatan?: string; kd_program?: string; kd_rek6?: string },
  opdMap: Map<string, PerdaOpdItem>
): { kd_urusan1: string; kd_urusan2: string } {
  const isPendapatan = (row.kd_rek6 || "").trim().startsWith("4");
  const candidates = isPendapatan
    ? [opdMap.get(row.kd_skpd)?.kd_urusan, row.kd_skpd.slice(0, 4)]
    : [
        row.kd_sub_kegiatan?.slice(0, 4),
        row.kd_program?.slice(0, 4),
        opdMap.get(row.kd_skpd)?.kd_urusan,
        row.kd_skpd.slice(0, 4),
      ];

  for (const c of candidates) {
    const val = (c || "").trim();
    if (/^\d\.\d{2}$/.test(val)) {
      return { kd_urusan1: val.split(".")[0], kd_urusan2: val };
    }
  }
  const fallback = row.kd_skpd.slice(0, 4);
  if (/^\d\.\d{2}$/.test(fallback)) {
    return { kd_urusan1: fallback.split(".")[0], kd_urusan2: fallback };
  }
  return { kd_urusan1: "4", kd_urusan2: "4.01" };
}

// =========================================================================
// LAMPIRAN I: RINGKASAN APBD (3 KOLOM SESUAI PERDA/Lampiran I.pdf)
// =========================================================================
export interface Lampiran1Row {
  key: string;
  kode: string;
  uraian: string;
  level: 1 | 2 | 3 | "total" | "spacer";
  jumlah: number | null;
  jumlahPerubahan: number | null;
}

export function buildLampiran1Rows(
  drkaRows: PerdaDrkaRow[],
  _tahap: TahapAnggaran = "PENYUSUNAN"
): Lampiran1Row[] {
  const sums = new Map<string, { murni: number; ubah: number }>();
  const add = (k: string, m: number, u: number) => {
    const cur = sums.get(k) || { murni: 0, ubah: 0 };
    cur.murni += m;
    cur.ubah += u;
    sums.set(k, cur);
  };

  let pendM = 0, pendU = 0;
  let belM = 0, belU = 0;
  let pemMasukM = 0, pemMasukU = 0;
  let pemKeluarM = 0, pemKeluarU = 0;

  for (const r of drkaRows) {
    const kd = (r.kd_rek6 || "").trim();
    const m = getDrkaNilai(r, "PENYUSUNAN");
    const u = getDrkaNilai(r, "PERUBAHAN");

    if (kd.startsWith("4")) {
      pendM += m; pendU += u;
      add("4", m, u);
      add(kd.slice(0, 3), m, u);
      add(kd.slice(0, 6), m, u);
    } else if (kd.startsWith("5")) {
      belM += m; belU += u;
      add("5", m, u);
      add(kd.slice(0, 3), m, u);
      add(kd.slice(0, 6), m, u);
    } else if (kd.startsWith("6.2")) {
      pemKeluarM += m; pemKeluarU += u;
      add("6", m, u);
      add("6.2", m, u);
      add(kd.slice(0, 6), m, u);
    } else if (kd.startsWith("6")) {
      pemMasukM += m; pemMasukU += u;
      add("6", m, u);
      add("6.1", m, u);
      add(kd.slice(0, 6), m, u);
    }
  }

  const surplusM = pendM - belM;
  const surplusU = pendU - belU;
  const pemNettoM = pemMasukM - pemKeluarM;
  const pemNettoU = pemMasukU - pemKeluarU;
  const silpaM = surplusM + pemNettoM;
  const silpaU = surplusU + pemNettoU;

  const gm = (k: string) => sums.get(k)?.murni || 0;
  const gu = (k: string) => sums.get(k)?.ubah || 0;
  const row = (
    key: string,
    kode: string,
    uraian: string,
    level: Lampiran1Row["level"],
    m: number | null,
    u: number | null
  ): Lampiran1Row => ({ key, kode, uraian, level, jumlah: m, jumlahPerubahan: u });

  return [
    row("4", "4", "PENDAPATAN DAERAH", 1, gm("4"), gu("4")),
    row("4.1", "4.1", "PENDAPATAN ASLI DAERAH (PAD)", 2, gm("4.1"), gu("4.1")),
    row("4.1.01", "4.1.01", "Pajak Daerah", 3, gm("4.1.01"), gu("4.1.01")),
    row("4.1.02", "4.1.02", "Retribusi Daerah", 3, gm("4.1.02"), gu("4.1.02")),
    row("4.1.03", "4.1.03", "Hasil Pengelolaan Kekayaan Daerah Yang Dipisahkan", 3, gm("4.1.03"), gu("4.1.03")),
    row("4.1.04", "4.1.04", "Lain-lain Pad Yang Sah", 3, gm("4.1.04"), gu("4.1.04")),
    row("4.2", "4.2", "PENDAPATAN TRANSFER", 2, gm("4.2"), gu("4.2")),
    row("4.2.01", "4.2.01", "Pendapatan Transfer Pemerintah Pusat", 3, gm("4.2.01"), gu("4.2.01")),
    row("4.2.02", "4.2.02", "Pendapatan Transfer Antar Daerah", 3, gm("4.2.02"), gu("4.2.02")),
    row("4.3", "4.3", "LAIN-LAIN PENDAPATAN DAERAH YANG SAH", 2, gm("4.3"), gu("4.3")),
    row("4.3.01", "4.3.01", "Pendapatan Hibah", 3, gm("4.3.01"), gu("4.3.01")),
    row("4.3.02", "4.3.02", "Dana Darurat", 3, gm("4.3.02"), gu("4.3.02")),
    row("4.3.03", "4.3.03", "Lain-lain Pendapatan Sesuai Dengan Ketentuan Peraturan Perundang-undangan", 3, gm("4.3.03"), gu("4.3.03")),
    row("total-4", "", "JUMLAH PENDAPATAN", "total", pendM, pendU),

    row("sp-1", "", "", "spacer", null, null),

    row("5", "5", "BELANJA DAERAH", 1, gm("5"), gu("5")),
    row("5.1", "5.1", "BELANJA OPERASI", 2, gm("5.1"), gu("5.1")),
    row("5.1.01", "5.1.01", "Belanja Pegawai", 3, gm("5.1.01"), gu("5.1.01")),
    row("5.1.02", "5.1.02", "Belanja Barang Dan Jasa", 3, gm("5.1.02"), gu("5.1.02")),
    row("5.1.03", "5.1.03", "Belanja Bunga", 3, gm("5.1.03"), gu("5.1.03")),
    row("5.1.05", "5.1.05", "Belanja Hibah", 3, gm("5.1.05"), gu("5.1.05")),
    row("5.1.06", "5.1.06", "Belanja Bantuan Sosial", 3, gm("5.1.06"), gu("5.1.06")),
    row("5.2", "5.2", "BELANJA MODAL", 2, gm("5.2"), gu("5.2")),
    row("5.2.01", "5.2.01", "Belanja Modal Tanah", 3, gm("5.2.01"), gu("5.2.01")),
    row("5.2.02", "5.2.02", "Belanja Modal Peralatan Dan Mesin", 3, gm("5.2.02"), gu("5.2.02")),
    row("5.2.03", "5.2.03", "Belanja Modal Gedung Dan Bangunan", 3, gm("5.2.03"), gu("5.2.03")),
    row("5.2.04", "5.2.04", "Belanja Modal Jalan, Jaringan, Dan Irigasi", 3, gm("5.2.04"), gu("5.2.04")),
    row("5.2.05", "5.2.05", "Belanja Modal Aset Tetap Lainnya", 3, gm("5.2.05"), gu("5.2.05")),
    row("5.2.06", "5.2.06", "Belanja Modal Aset Lainnya", 3, gm("5.2.06"), gu("5.2.06")),
    row("5.3", "5.3", "BELANJA TIDAK TERDUGA", 2, gm("5.3"), gu("5.3")),
    row("5.3.01", "5.3.01", "Belanja Tidak Terduga", 3, gm("5.3.01"), gu("5.3.01")),
    row("5.4", "5.4", "BELANJA TRANSFER", 2, gm("5.4"), gu("5.4")),
    row("5.4.01", "5.4.01", "Belanja Bagi Hasil", 3, gm("5.4.01"), gu("5.4.01")),
    row("5.4.02", "5.4.02", "Belanja Bantuan Keuangan", 3, gm("5.4.02"), gu("5.4.02")),
    row("total-5", "", "JUMLAH BELANJA", "total", belM, belU),

    row("sp-2", "", "", "spacer", null, null),
    row("surplus", "", "SURPLUS/(DEFISIT)", "total", surplusM, surplusU),
    row("sp-3", "", "", "spacer", null, null),

    row("6", "6", "PEMBIAYAAN DAERAH", 1, null, null),
    row("6.1", "6.1", "PENERIMAAN PEMBIAYAAN", 2, gm("6.1"), gu("6.1")),
    row("6.1.01", "6.1.01", "Sisa Lebih Perhitungan Anggaran Tahun Sebelumnya", 3, gm("6.1.01"), gu("6.1.01")),
    row("total-6.1", "", "JUMLAH PENERIMAAN PEMBIAYAAN", "total", pemMasukM, pemMasukU),

    row("sp-4", "", "", "spacer", null, null),

    row("6.2", "6.2", "PENGELUARAN PEMBIAYAAN", 2, gm("6.2"), gu("6.2")),
    row("6.2.02", "6.2.02", "Penyertaan Modal Daerah", 3, gm("6.2.02"), gu("6.2.02")),
    row("total-6.2", "", "JUMLAH PENGELUARAN PEMBIAYAAN", "total", pemKeluarM, pemKeluarU),

    row("sp-5", "", "", "spacer", null, null),
    row("netto", "", "PEMBIAYAAN NETTO", "total", pemNettoM, pemNettoU),
    row("silpa", "", "SISA LEBIH PEMBIAYAAN ANGGARAN TAHUN BERKENAAN (SILPA)", "total", silpaM, silpaU),
  ];
}

// =========================================================================
// LAMPIRAN II: RINGKASAN APBD MENURUT URUSAN & ORGANISASI (6 KOLOM)
// =========================================================================
export interface Lampiran2Row {
  key: string;
  kode: string;
  uraian: string;
  level: 0 | 1 | 2 | 3; // 0 = summary/total, 1 = urusan, 2 = bidang, 3 = opd
  pendapatan: number;
  belanjaTidakLangsung: number;
  belanjaLangsung: number;
  jumlahBelanja: number;
  pendapatanPerubahan: number;
  belanjaTidakLangsungPerubahan: number;
  belanjaLangsungPerubahan: number;
  jumlahBelanjaPerubahan: number;
}

export function buildLampiran2Rows(
  opds: PerdaOpdItem[],
  drkaRows: PerdaDrkaRow[],
  urusanList: PerdaUrusanItem[],
  selectedOpdId: string,
  _tahap: TahapAnggaran = "PENYUSUNAN"
): Lampiran2Row[] {
  const { u1Map, u2Map } = buildUrusanLookup(urusanList);
  const opdMap = new Map(opds.map((o) => [o.kd_skpd, o]));
  const selectedKdSkpd =
    selectedOpdId && selectedOpdId !== "ALL"
      ? opds.find((o) => o.id === selectedOpdId || o.kd_skpd === selectedOpdId)?.kd_skpd || selectedOpdId
      : null;

  type Totals = {
    pend: number; btl: number; bl: number; jml: number;
    pendU: number; btlU: number; blU: number; jmlU: number;
  };
  const emptyTotals = (): Totals => ({
    pend: 0, btl: 0, bl: 0, jml: 0,
    pendU: 0, btlU: 0, blU: 0, jmlU: 0,
  });

  const u1Totals = new Map<string, Totals>();
  const u2Totals = new Map<string, Totals>();
  const opdInBidangTotals = new Map<string, { kd_urusan2: string; kd_skpd: string; nm_skpd: string; t: Totals }>();
  const grand = emptyTotals();

  const ensureOpd = (kd_urusan2: string, kd_skpd: string, nm_skpd: string) => {
    const k = `${kd_urusan2}__${kd_skpd}`;
    let entry = opdInBidangTotals.get(k);
    if (!entry) {
      entry = { kd_urusan2, kd_skpd, nm_skpd, t: emptyTotals() };
      opdInBidangTotals.set(k, entry);
    }
    return entry;
  };

  for (const o of opds) {
    if (selectedKdSkpd && o.kd_skpd !== selectedKdSkpd) continue;
    const { kd_urusan1, kd_urusan2 } = resolveBidangUrusan({ kd_skpd: o.kd_skpd }, opdMap);
    if (!u1Totals.has(kd_urusan1)) u1Totals.set(kd_urusan1, emptyTotals());
    if (!u2Totals.has(kd_urusan2)) u2Totals.set(kd_urusan2, emptyTotals());
    ensureOpd(kd_urusan2, o.kd_skpd, o.nm_skpd);
  }

  for (const r of drkaRows) {
    if (selectedKdSkpd && r.kd_skpd !== selectedKdSkpd) continue;
    const kd = (r.kd_rek6 || "").trim();
    const valM = getDrkaNilai(r, "PENYUSUNAN");
    const valU = getDrkaNilai(r, "PERUBAHAN");
    if (!kd.startsWith("4") && !kd.startsWith("5")) continue;

    const { kd_urusan1, kd_urusan2 } = resolveBidangUrusan(r, opdMap);
    if (!u1Totals.has(kd_urusan1)) u1Totals.set(kd_urusan1, emptyTotals());
    if (!u2Totals.has(kd_urusan2)) u2Totals.set(kd_urusan2, emptyTotals());

    const t1 = u1Totals.get(kd_urusan1)!;
    const t2 = u2Totals.get(kd_urusan2)!;
    const opdEntry = ensureOpd(kd_urusan2, r.kd_skpd, r.nm_skpd);

    if (kd.startsWith("4")) {
      grand.pend += valM; grand.pendU += valU;
      t1.pend += valM; t1.pendU += valU;
      t2.pend += valM; t2.pendU += valU;
      opdEntry.t.pend += valM; opdEntry.t.pendU += valU;
    } else if (kd.startsWith("5")) {
      const isBL = kd.startsWith("5.1.02") || kd.startsWith("5.2");
      grand.jml += valM; grand.jmlU += valU;
      t1.jml += valM; t1.jmlU += valU;
      t2.jml += valM; t2.jmlU += valU;
      opdEntry.t.jml += valM; opdEntry.t.jmlU += valU;
      if (isBL) {
        grand.bl += valM; grand.blU += valU;
        t1.bl += valM; t1.blU += valU;
        t2.bl += valM; t2.blU += valU;
        opdEntry.t.bl += valM; opdEntry.t.blU += valU;
      } else {
        grand.btl += valM; grand.btlU += valU;
        t1.btl += valM; t1.btlU += valU;
        t2.btl += valM; t2.btlU += valU;
        opdEntry.t.btl += valM; opdEntry.t.btlU += valU;
      }
    }
  }

  const mkRow = (key: string, kode: string, uraian: string, level: Lampiran2Row["level"], t: Totals): Lampiran2Row => ({
    key,
    kode,
    uraian,
    level,
    pendapatan: t.pend,
    belanjaTidakLangsung: t.btl,
    belanjaLangsung: t.bl,
    jumlahBelanja: t.jml,
    pendapatanPerubahan: t.pendU,
    belanjaTidakLangsungPerubahan: t.btlU,
    belanjaLangsungPerubahan: t.blU,
    jumlahBelanjaPerubahan: t.jmlU,
  });

  const rows: Lampiran2Row[] = [mkRow("top-total", "", "", 0, grand)];

  const sortedU1 = Array.from(u1Totals.keys()).sort((a, b) => a.localeCompare(b));
  for (const u1 of sortedU1) {
    rows.push(mkRow(`u1-${u1}`, u1, u1Map.get(u1) || `URUSAN ${u1}`, 1, u1Totals.get(u1)!));

    const sortedU2 = Array.from(u2Totals.keys())
      .filter((u2) => u2.startsWith(`${u1}.`))
      .sort((a, b) => a.localeCompare(b));

    for (const u2 of sortedU2) {
      rows.push(mkRow(`u2-${u2}`, u2, u2Map.get(u2) || `Bidang Urusan ${u2}`, 2, u2Totals.get(u2)!));

      const opdChildren = Array.from(opdInBidangTotals.values())
        .filter((o) => o.kd_urusan2 === u2)
        .sort((a, b) => a.kd_skpd.localeCompare(b.kd_skpd));

      for (const o of opdChildren) {
        rows.push(mkRow(`opd-${u2}-${o.kd_skpd}`, o.kd_skpd, o.nm_skpd, 3, o.t));
      }
    }
  }

  return rows;
}

// =========================================================================
// LAMPIRAN III: RINCIAN APBD PER OPD (SESUAI Lampiran III Perbup.pdf)
// =========================================================================
export interface PerdaDpoRow {
  kd_skpd: string;
  kd_sub_kegiatan: string;
  kd_rek6: string;
  kd_sumdan?: string | null;
  catatan?: string | null;
  catatan_ubah?: string | null;
}

export interface Lampiran3Row {
  key: string;
  codes: string[]; // 12 sub-kolom kode rekening
  uraian: string;
  isBold: boolean;
  isSummary?: boolean;
  isSpacer?: boolean;
  sebelum: number | null;
  setelah: number | null;
  selisih: number | null;
  penjelasan: string;
  keterangan: string;
}

export interface Lampiran3Result {
  urusanLabel: string;
  organisasiLabel: string;
  rows: Lampiran3Row[];
}

function splitProgKegSub(kd_urusan2: string, kd_program: string, kd_kegiatan: string, kd_sub_kegiatan: string) {
  let prog = (kd_program || "").trim();
  if (prog.startsWith(`${kd_urusan2}.`)) prog = prog.slice(kd_urusan2.length + 1);
  else if (prog.includes(".")) prog = prog.split(".").pop() || prog;

  let keg = (kd_kegiatan || "").trim();
  if (kd_program && keg.startsWith(`${kd_program}.`)) {
    keg = keg.slice(kd_program.length + 1);
  } else {
    const parts = keg.split(".");
    if (parts.length >= 2) keg = parts.slice(-2).join(".");
  }

  let sub = (kd_sub_kegiatan || "").trim();
  if (kd_kegiatan && sub.startsWith(`${kd_kegiatan}.`)) {
    sub = sub.slice(kd_kegiatan.length + 1);
  } else if (sub.includes(".")) {
    sub = sub.split(".").pop() || sub;
  }

  return { prog: prog || "00", keg: keg || "0.00", sub: sub || "00" };
}

function make12Codes(
  u1: string,
  u2: string,
  orgCode: string,
  prog: string,
  keg: string,
  sub: string,
  rekParts: string[]
): string[] {
  const bidang = u2.includes(".") ? u2.split(".")[1] : u2;
  const paddedRek = [
    rekParts[0] || "",
    rekParts[1] || "",
    rekParts[2] || "",
    rekParts[3] || "",
    rekParts[4] || "",
    rekParts[5] || "",
  ];
  return [u1, bidang, orgCode, prog, keg, sub, ...paddedRek];
}

export function buildLampiran3Data(
  opd: PerdaOpdItem | null | undefined,
  drkaRows: PerdaDrkaRow[],
  dpoRows: PerdaDpoRow[],
  urusanList: PerdaUrusanItem[],
  rekeningNames: Record<string, string>,
  sumberDanaMap: Record<string, string>,
  tahap: TahapAnggaran
): Lampiran3Result {
  if (!opd) {
    return {
      urusanLabel: "-",
      organisasiLabel: "-",
      rows: [],
    };
  }

  const { u2Map } = buildUrusanLookup(urusanList);
  const opdMap = new Map([[opd.kd_skpd, opd]]);
  const primaryUrusan = resolveBidangUrusan({ kd_skpd: opd.kd_skpd }, opdMap);
  const urusanName = u2Map.get(primaryUrusan.kd_urusan2) || opd.nm_urusan || "";
  const urusanLabel = `${primaryUrusan.kd_urusan2} - ${urusanName}`;
  const organisasiLabel = `${opd.kd_skpd} - ${opd.nm_skpd}`;
  const orgCode = `${opd.kd_skpd}.0000`;

  // Lookup Penjelasan & Keterangan per (kd_sub_kegiatan, kd_rek6) dari trdpo
  const dpoMetaMap = new Map<string, { catatans: Set<string>; sumdans: Set<string> }>();
  for (const d of dpoRows) {
    if (d.kd_skpd !== opd.kd_skpd) continue;
    const key = `${d.kd_sub_kegiatan}__${d.kd_rek6}`;
    let meta = dpoMetaMap.get(key);
    if (!meta) {
      meta = { catatans: new Set(), sumdans: new Set() };
      dpoMetaMap.set(key, meta);
    }
    const cat =
      tahap === "PERUBAHAN"
        ? (d.catatan_ubah || d.catatan || "").trim()
        : (d.catatan || "").trim();
    if (cat) meta.catatans.add(cat);
    const sd = (d.kd_sumdan || "").trim();
    if (sd) meta.sumdans.add(sumberDanaMap[sd] || sd);
  }

  const opdDrka = drkaRows.filter((r) => r.kd_skpd === opd.kd_skpd);
  const rows: Lampiran3Row[] = [];

  type ValPair = { m: number; u: number };
  const addPair = (map: Map<string, ValPair>, k: string, m: number, u: number) => {
    const cur = map.get(k) || { m: 0, u: 0 };
    cur.m += m;
    cur.u += u;
    map.set(k, cur);
  };

  const getRekName = (kd: string, fallback?: string) => {
    if (rekeningNames[kd]) return rekeningNames[kd];
    if (fallback) return fallback;
    if (kd === "4") return "PENDAPATAN DAERAH";
    if (kd === "5") return "BELANJA DAERAH";
    if (kd === "6") return "PEMBIAYAAN DAERAH";
    return kd;
  };

  // Helper untuk build tree rekening (level 1..6) di bawah prefix kode
  const pushRekeningTree = (
    prefixKey: string,
    u1: string,
    u2: string,
    prog: string,
    keg: string,
    sub: string,
    items: PerdaDrkaRow[],
    includeMeta: boolean
  ) => {
    const sums = new Map<string, ValPair>();
    const leafNames = new Map<string, string>();
    const leafMeta = new Map<string, { penjelasan: string; keterangan: string }>();

    for (const r of items) {
      const kd = (r.kd_rek6 || "").trim();
      const parts = kd.split(".");
      const m = getDrkaNilai(r, "PENYUSUNAN");
      const u = getDrkaNilai(r, "PERUBAHAN");
      leafNames.set(kd, r.nm_rek6);
      if (includeMeta) {
        const meta = dpoMetaMap.get(`${r.kd_sub_kegiatan}__${kd}`);
        if (meta) {
          leafMeta.set(kd, {
            penjelasan: Array.from(meta.catatans).join("; "),
            keterangan: Array.from(meta.sumdans).join(", "),
          });
        }
      }
      for (let i = 1; i <= parts.length; i++) {
        addPair(sums, parts.slice(0, i).join("."), m, u);
      }
    }

    const sortedCodes = Array.from(sums.keys()).sort((a, b) => a.localeCompare(b));
    for (const kd of sortedCodes) {
      const parts = kd.split(".");
      const v = sums.get(kd)!;
      const isBold = parts.length <= 2;
      const meta = leafMeta.get(kd);
      rows.push({
        key: `${prefixKey}-rek-${kd}`,
        codes: make12Codes(u1, u2, orgCode, prog, keg, sub, parts),
        uraian: getRekName(kd, leafNames.get(kd)),
        isBold,
        sebelum: v.m,
        setelah: v.u,
        selisih: v.u - v.m,
        penjelasan: meta?.penjelasan || "",
        keterangan: meta?.keterangan || "",
      });
    }
  };

  // 1. PENDAPATAN DAERAH (4.x)
  const pendRows = opdDrka.filter((r) => (r.kd_rek6 || "").trim().startsWith("4"));
  let totalPendM = 0;
  let totalPendU = 0;
  for (const r of pendRows) {
    totalPendM += getDrkaNilai(r, "PENYUSUNAN");
    totalPendU += getDrkaNilai(r, "PERUBAHAN");
  }

  if (pendRows.length > 0) {
    pushRekeningTree(
      "pend",
      primaryUrusan.kd_urusan1,
      primaryUrusan.kd_urusan2,
      "00",
      "0.00",
      "00",
      pendRows,
      true
    );
    rows.push({
      key: "total-pend",
      codes: Array(12).fill(""),
      uraian: "JUMLAH PENDAPATAN",
      isBold: true,
      isSummary: true,
      sebelum: totalPendM,
      setelah: totalPendU,
      selisih: totalPendU - totalPendM,
      penjelasan: "",
      keterangan: "",
    });
    rows.push({
      key: "sp-pend",
      codes: Array(12).fill(""),
      uraian: "",
      isBold: false,
      isSpacer: true,
      sebelum: null,
      setelah: null,
      selisih: null,
      penjelasan: "",
      keterangan: "",
    });
  }

  // 2. BELANJA DAERAH (5.x)
  const belRows = opdDrka.filter((r) => (r.kd_rek6 || "").trim().startsWith("5"));
  let totalBelM = 0;
  let totalBelU = 0;
  for (const r of belRows) {
    totalBelM += getDrkaNilai(r, "PENYUSUNAN");
    totalBelU += getDrkaNilai(r, "PERUBAHAN");
  }

  if (belRows.length > 0) {
    rows.push({
      key: "bel-header",
      codes: Array(12).fill(""),
      uraian: "BELANJA DAERAH",
      isBold: true,
      isSummary: true,
      sebelum: totalBelM,
      setelah: totalBelU,
      selisih: totalBelU - totalBelM,
      penjelasan: "",
      keterangan: "",
    });

    // Group by Bidang -> Program -> Kegiatan -> Sub Kegiatan
    const bidangMap = new Map<
      string,
      {
        u1: string;
        u2: string;
        v: ValPair;
        progs: Map<
          string,
          {
            kd_program: string;
            nm_program: string;
            v: ValPair;
            kegs: Map<
              string,
              {
                kd_kegiatan: string;
                nm_kegiatan: string;
                v: ValPair;
                subs: Map<
                  string,
                  {
                    kd_sub_kegiatan: string;
                    nm_sub_kegiatan: string;
                    v: ValPair;
                    items: PerdaDrkaRow[];
                  }
                >;
              }
            >;
          }
        >;
      }
    >();

    for (const r of belRows) {
      const m = getDrkaNilai(r, "PENYUSUNAN");
      const u = getDrkaNilai(r, "PERUBAHAN");
      const { kd_urusan1, kd_urusan2 } = resolveBidangUrusan(r, opdMap);

      let bNode = bidangMap.get(kd_urusan2);
      if (!bNode) {
        bNode = { u1: kd_urusan1, u2: kd_urusan2, v: { m: 0, u: 0 }, progs: new Map() };
        bidangMap.set(kd_urusan2, bNode);
      }
      bNode.v.m += m;
      bNode.v.u += u;

      let pNode = bNode.progs.get(r.kd_program);
      if (!pNode) {
        pNode = {
          kd_program: r.kd_program,
          nm_program: r.nm_program,
          v: { m: 0, u: 0 },
          kegs: new Map(),
        };
        bNode.progs.set(r.kd_program, pNode);
      }
      pNode.v.m += m;
      pNode.v.u += u;

      let kNode = pNode.kegs.get(r.kd_kegiatan);
      if (!kNode) {
        kNode = {
          kd_kegiatan: r.kd_kegiatan,
          nm_kegiatan: r.nm_kegiatan,
          v: { m: 0, u: 0 },
          subs: new Map(),
        };
        pNode.kegs.set(r.kd_kegiatan, kNode);
      }
      kNode.v.m += m;
      kNode.v.u += u;

      let sNode = kNode.subs.get(r.kd_sub_kegiatan);
      if (!sNode) {
        sNode = {
          kd_sub_kegiatan: r.kd_sub_kegiatan,
          nm_sub_kegiatan: r.nm_sub_kegiatan,
          v: { m: 0, u: 0 },
          items: [],
        };
        kNode.subs.set(r.kd_sub_kegiatan, sNode);
      }
      sNode.v.m += m;
      sNode.v.u += u;
      sNode.items.push(r);
    }

    for (const [, bNode] of Array.from(bidangMap.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
      const bName = (u2Map.get(bNode.u2) || bNode.u2).toUpperCase();
      rows.push({
        key: `b-${bNode.u2}`,
        codes: make12Codes(bNode.u1, bNode.u2, orgCode, "", "", "", []),
        uraian: `URUSAN PEMERINTAHAN BIDANG ${bName}`,
        isBold: true,
        sebelum: bNode.v.m,
        setelah: bNode.v.u,
        selisih: bNode.v.u - bNode.v.m,
        penjelasan: "",
        keterangan: "",
      });

      for (const [, pNode] of Array.from(bNode.progs.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
        const { prog } = splitProgKegSub(bNode.u2, pNode.kd_program, "", "");
        rows.push({
          key: `p-${bNode.u2}-${pNode.kd_program}`,
          codes: make12Codes(bNode.u1, bNode.u2, orgCode, prog, "", "", []),
          uraian: pNode.nm_program.toUpperCase(),
          isBold: true,
          sebelum: pNode.v.m,
          setelah: pNode.v.u,
          selisih: pNode.v.u - pNode.v.m,
          penjelasan: "",
          keterangan: "",
        });

        for (const [, kNode] of Array.from(pNode.kegs.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
          const { keg } = splitProgKegSub(bNode.u2, pNode.kd_program, kNode.kd_kegiatan, "");
          rows.push({
            key: `k-${bNode.u2}-${kNode.kd_kegiatan}`,
            codes: make12Codes(bNode.u1, bNode.u2, orgCode, prog, keg, "", []),
            uraian: kNode.nm_kegiatan,
            isBold: true,
            sebelum: kNode.v.m,
            setelah: kNode.v.u,
            selisih: kNode.v.u - kNode.v.m,
            penjelasan: "",
            keterangan: "",
          });

          for (const [, sNode] of Array.from(kNode.subs.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
            const { sub } = splitProgKegSub(
              bNode.u2,
              pNode.kd_program,
              kNode.kd_kegiatan,
              sNode.kd_sub_kegiatan
            );
            rows.push({
              key: `s-${bNode.u2}-${sNode.kd_sub_kegiatan}`,
              codes: make12Codes(bNode.u1, bNode.u2, orgCode, prog, keg, sub, []),
              uraian: sNode.nm_sub_kegiatan,
              isBold: false,
              sebelum: sNode.v.m,
              setelah: sNode.v.u,
              selisih: sNode.v.u - sNode.v.m,
              penjelasan: "",
              keterangan: "",
            });

            pushRekeningTree(
              `sub-${sNode.kd_sub_kegiatan}`,
              bNode.u1,
              bNode.u2,
              prog,
              keg,
              sub,
              sNode.items,
              true
            );
          }
        }
      }
    }

    rows.push({
      key: "total-bel",
      codes: Array(12).fill(""),
      uraian: "JUMLAH BELANJA",
      isBold: true,
      isSummary: true,
      sebelum: totalBelM,
      setelah: totalBelU,
      selisih: totalBelU - totalBelM,
      penjelasan: "",
      keterangan: "",
    });
  }

  // 3. SURPLUS/(DEFISIT) & PEMBIAYAAN
  let pemMasukM = 0, pemMasukU = 0;
  let pemKeluarM = 0, pemKeluarU = 0;
  for (const r of opdDrka) {
    const kd = (r.kd_rek6 || "").trim();
    const m = getDrkaNilai(r, "PENYUSUNAN");
    const u = getDrkaNilai(r, "PERUBAHAN");
    if (kd.startsWith("6.2")) {
      pemKeluarM += m;
      pemKeluarU += u;
    } else if (kd.startsWith("6")) {
      pemMasukM += m;
      pemMasukU += u;
    }
  }

  const surplusM = totalPendM - totalBelM;
  const surplusU = totalPendU - totalBelU;
  const pemNettoM = pemMasukM - pemKeluarM;
  const pemNettoU = pemMasukU - pemKeluarU;

  rows.push(
    {
      key: "sp-end-1",
      codes: Array(12).fill(""),
      uraian: "",
      isBold: false,
      isSpacer: true,
      sebelum: null,
      setelah: null,
      selisih: null,
      penjelasan: "",
      keterangan: "",
    },
    {
      key: "surplus",
      codes: Array(12).fill(""),
      uraian: "SURPLUS/(DEFISIT)",
      isBold: true,
      isSummary: true,
      sebelum: surplusM,
      setelah: surplusU,
      selisih: surplusU - surplusM,
      penjelasan: "",
      keterangan: "",
    },
    {
      key: "sp-end-2",
      codes: Array(12).fill(""),
      uraian: "",
      isBold: false,
      isSpacer: true,
      sebelum: null,
      setelah: null,
      selisih: null,
      penjelasan: "",
      keterangan: "",
    },
    {
      key: "pembiayaan",
      codes: Array(12).fill(""),
      uraian: "PEMBIAYAAN",
      isBold: true,
      isSummary: true,
      sebelum: pemNettoM,
      setelah: pemNettoU,
      selisih: pemNettoU - pemNettoM,
      penjelasan: "",
      keterangan: "",
    },
    {
      key: "pem-masuk",
      codes: Array(12).fill(""),
      uraian: "Jumlah Penerimaan Pembiayaan",
      isBold: true,
      isSummary: true,
      sebelum: pemMasukM,
      setelah: pemMasukU,
      selisih: pemMasukU - pemMasukM,
      penjelasan: "",
      keterangan: "",
    },
    {
      key: "pem-keluar",
      codes: Array(12).fill(""),
      uraian: "Jumlah Pengeluaran Pembiayaan",
      isBold: true,
      isSummary: true,
      sebelum: pemKeluarM,
      setelah: pemKeluarU,
      selisih: pemKeluarU - pemKeluarM,
      penjelasan: "",
      keterangan: "",
    }
  );

  return {
    urusanLabel,
    organisasiLabel,
    rows,
  };
}

// =========================================================================
// LAMPIRAN IV: REKAPITULASI BELANJA MENURUT URUSAN, ORGANISASI, PROGRAM & KEGIATAN (6 KOLOM)
// =========================================================================
export interface Lampiran4Row {
  key: string;
  kode: string;
  uraian: string;
  level: 0 | 1 | 2 | 3 | 4 | 5; // 0=total, 1=urusan, 2=bidang, 3=opd, 4=program, 5=kegiatan
  pegawai: number;
  barangJasa: number;
  modal: number;
  jumlah: number;
  pegawaiPerubahan: number;
  barangJasaPerubahan: number;
  modalPerubahan: number;
  jumlahPerubahan: number;
}

export function buildLampiran4Rows(
  opds: PerdaOpdItem[],
  drkaRows: PerdaDrkaRow[],
  urusanList: PerdaUrusanItem[],
  selectedOpdId: string,
  _tahap: TahapAnggaran = "PENYUSUNAN"
): Lampiran4Row[] {
  const { u1Map, u2Map } = buildUrusanLookup(urusanList);
  const opdMap = new Map(opds.map((o) => [o.kd_skpd, o]));
  const selectedKdSkpd =
    selectedOpdId && selectedOpdId !== "ALL"
      ? opds.find((o) => o.id === selectedOpdId || o.kd_skpd === selectedOpdId)?.kd_skpd || selectedOpdId
      : null;

  type BelTotals = {
    peg: number; bj: number; mod: number; jml: number;
    pegU: number; bjU: number; modU: number; jmlU: number;
  };
  const empty = (): BelTotals => ({
    peg: 0, bj: 0, mod: 0, jml: 0,
    pegU: 0, bjU: 0, modU: 0, jmlU: 0,
  });
  const addBel = (t: BelTotals, kd: string, valM: number, valU: number) => {
    if (kd.startsWith("5.1.01")) {
      t.peg += valM; t.jml += valM;
      t.pegU += valU; t.jmlU += valU;
    } else if (kd.startsWith("5.1.02")) {
      t.bj += valM; t.jml += valM;
      t.bjU += valU; t.jmlU += valU;
    } else if (kd.startsWith("5.2")) {
      t.mod += valM; t.jml += valM;
      t.modU += valU; t.jmlU += valU;
    }
  };

  const grand = empty();
  const u1MapT = new Map<string, BelTotals>();
  const u2MapT = new Map<string, BelTotals>();
  const opdNodeMap = new Map<string, { u2: string; kd_skpd: string; nm_skpd: string; t: BelTotals }>();
  const progNodeMap = new Map<string, { opdKey: string; kd_program: string; nm_program: string; t: BelTotals }>();
  const kegNodeMap = new Map<string, { progKey: string; kd_kegiatan: string; nm_kegiatan: string; t: BelTotals }>();

  for (const r of drkaRows) {
    if (selectedKdSkpd && r.kd_skpd !== selectedKdSkpd) continue;
    const kd = (r.kd_rek6 || "").trim();
    if (!kd.startsWith("5")) continue;
    const valM = getDrkaNilai(r, "PENYUSUNAN");
    const valU = getDrkaNilai(r, "PERUBAHAN");

    const { kd_urusan1, kd_urusan2 } = resolveBidangUrusan(r, opdMap);
    if (!u1MapT.has(kd_urusan1)) u1MapT.set(kd_urusan1, empty());
    if (!u2MapT.has(kd_urusan2)) u2MapT.set(kd_urusan2, empty());

    const opdKey = `${kd_urusan2}__${r.kd_skpd}`;
    if (!opdNodeMap.has(opdKey)) {
      opdNodeMap.set(opdKey, { u2: kd_urusan2, kd_skpd: r.kd_skpd, nm_skpd: r.nm_skpd, t: empty() });
    }

    const progKey = `${opdKey}__${r.kd_program}`;
    if (!progNodeMap.has(progKey)) {
      progNodeMap.set(progKey, {
        opdKey,
        kd_program: r.kd_program,
        nm_program: r.nm_program,
        t: empty(),
      });
    }

    const kegKey = `${progKey}__${r.kd_kegiatan}`;
    if (!kegNodeMap.has(kegKey)) {
      kegNodeMap.set(kegKey, {
        progKey,
        kd_kegiatan: r.kd_kegiatan,
        nm_kegiatan: r.nm_kegiatan,
        t: empty(),
      });
    }

    addBel(grand, kd, valM, valU);
    addBel(u1MapT.get(kd_urusan1)!, kd, valM, valU);
    addBel(u2MapT.get(kd_urusan2)!, kd, valM, valU);
    addBel(opdNodeMap.get(opdKey)!.t, kd, valM, valU);
    addBel(progNodeMap.get(progKey)!.t, kd, valM, valU);
    addBel(kegNodeMap.get(kegKey)!.t, kd, valM, valU);
  }

  const mkRow = (key: string, kode: string, uraian: string, level: Lampiran4Row["level"], t: BelTotals): Lampiran4Row => ({
    key,
    kode,
    uraian,
    level,
    pegawai: t.peg,
    barangJasa: t.bj,
    modal: t.mod,
    jumlah: t.jml,
    pegawaiPerubahan: t.pegU,
    barangJasaPerubahan: t.bjU,
    modalPerubahan: t.modU,
    jumlahPerubahan: t.jmlU,
  });

  const rows: Lampiran4Row[] = [mkRow("top-total", "", "", 0, grand)];

  const sortedU1 = Array.from(u1MapT.keys()).sort((a, b) => a.localeCompare(b));
  for (const u1 of sortedU1) {
    rows.push(mkRow(`u1-${u1}`, u1, u1Map.get(u1) || `URUSAN ${u1}`, 1, u1MapT.get(u1)!));

    const sortedU2 = Array.from(u2MapT.keys())
      .filter((u2) => u2.startsWith(`${u1}.`))
      .sort((a, b) => a.localeCompare(b));

    for (const u2 of sortedU2) {
      rows.push(mkRow(`u2-${u2}`, u2, u2Map.get(u2) || `Bidang Urusan ${u2}`, 2, u2MapT.get(u2)!));

      const opdsInU2 = Array.from(opdNodeMap.entries())
        .filter(([, v]) => v.u2 === u2)
        .sort((a, b) => a[1].kd_skpd.localeCompare(b[1].kd_skpd));

      for (const [opdKey, o] of opdsInU2) {
        rows.push(mkRow(`opd-${opdKey}`, `${u2}..${o.kd_skpd}`, o.nm_skpd, 3, o.t));

        const progsInOpd = Array.from(progNodeMap.entries())
          .filter(([, v]) => v.opdKey === opdKey)
          .sort((a, b) => a[1].kd_program.localeCompare(b[1].kd_program));

        for (const [progKey, p] of progsInOpd) {
          rows.push(mkRow(`prog-${progKey}`, `${u2}.${o.kd_skpd}.${p.kd_program}`, p.nm_program.toUpperCase(), 4, p.t));

          const kegsInProg = Array.from(kegNodeMap.entries())
            .filter(([, v]) => v.progKey === progKey)
            .sort((a, b) => a[1].kd_kegiatan.localeCompare(b[1].kd_kegiatan));

          for (const [kegKey, k] of kegsInProg) {
            rows.push(mkRow(`keg-${kegKey}`, `${u2}.${o.kd_skpd}.${k.kd_kegiatan}`, k.nm_kegiatan, 5, k.t));
          }
        }
      }
    }
  }

  return rows;
}

// =========================================================================
// LAMPIRAN V: KESELARASAN URUSAN & FUNGSI (SESUAI PERDA/Lampiran V.pdf)
// =========================================================================
export interface Lampiran5Row {
  key: string;
  kdFungsi: string;
  kdSubFungsi: string;
  kdUrusan: string;
  kdBidang: string;
  uraian: string;
  isFungsiHeader: boolean;
  operasi: number;
  modal: number;
  btt: number;
  transfer: number;
  jumlah: number;
  operasiPerubahan: number;
  modalPerubahan: number;
  bttPerubahan: number;
  transferPerubahan: number;
  jumlahPerubahan: number;
}

const FUNGSI_STRUCTURE: Array<{
  kdFungsi: string;
  uraian: string;
  items: Array<{ kdSubFungsi: string; kdUrusan: string; kdBidang: string; uraian: string }>;
}> = [
  {
    kdFungsi: "1",
    uraian: "Pelayanan Umum",
    items: [
      { kdSubFungsi: "03", kdUrusan: "2", kdBidang: "16", uraian: "Komunikasi Dan Informatika" },
      { kdSubFungsi: "05", kdUrusan: "5", kdBidang: "01", uraian: "Perencanaan Pembangunan" },
      { kdSubFungsi: "06", kdUrusan: "5", kdBidang: "05", uraian: "Penelitian Dan Pengembangan" },
      { kdSubFungsi: "07", kdUrusan: "5", kdBidang: "04", uraian: "Pendidikan Dan Pelatihan" },
      { kdSubFungsi: "08", kdUrusan: "5", kdBidang: "02", uraian: "Keuangan" },
      { kdSubFungsi: "09", kdUrusan: "5", kdBidang: "03", uraian: "Kepegawaian" },
      { kdSubFungsi: "10", kdUrusan: "4", kdBidang: "01", uraian: "Sekretariat Daerah" },
      { kdSubFungsi: "11", kdUrusan: "4", kdBidang: "02", uraian: "Sekretariat Dprd" },
      { kdSubFungsi: "12", kdUrusan: "6", kdBidang: "01", uraian: "Inspektorat" },
      { kdSubFungsi: "13", kdUrusan: "7", kdBidang: "01", uraian: "Kecamatan" },
    ],
  },
  {
    kdFungsi: "2",
    uraian: "Ketertiban dan ketentraman",
    items: [
      { kdSubFungsi: "01", kdUrusan: "8", kdBidang: "01", uraian: "Kesatuan Bangsa Dan Politik Dalam Negeri-ketentraman,ketertiban Umum Dan Perlindungan Masyarakat" },
      { kdSubFungsi: "02", kdUrusan: "1", kdBidang: "05", uraian: "Ketenteraman, Ketertiban Umum Dan Perlindungan Masyarakat" },
    ],
  },
  {
    kdFungsi: "3",
    uraian: "Ekonomi",
    items: [
      { kdSubFungsi: "01", kdUrusan: "2", kdBidang: "15", uraian: "Perhubungan" },
      { kdSubFungsi: "02", kdUrusan: "2", kdBidang: "07", uraian: "Tenaga Kerja" },
      { kdSubFungsi: "03", kdUrusan: "2", kdBidang: "17", uraian: "Koperasi, Usaha Kecil Dan Menengah" },
      { kdSubFungsi: "04", kdUrusan: "2", kdBidang: "18", uraian: "Penanaman Modal" },
      { kdSubFungsi: "05", kdUrusan: "2", kdBidang: "13", uraian: "Pemberdayaan Masyarakat Dan Desa" },
      { kdSubFungsi: "06", kdUrusan: "3", kdBidang: "27", uraian: "Pertanian" },
      { kdSubFungsi: "07", kdUrusan: "3", kdBidang: "28", uraian: "Kehutanan" },
      { kdSubFungsi: "08", kdUrusan: "3", kdBidang: "29", uraian: "Energi Dan Sumber Daya Mineral" },
      { kdSubFungsi: "09", kdUrusan: "3", kdBidang: "25", uraian: "Kelautan Dan Perikanan" },
      { kdSubFungsi: "10", kdUrusan: "3", kdBidang: "30", uraian: "Perdagangan" },
      { kdSubFungsi: "11", kdUrusan: "3", kdBidang: "31", uraian: "Perindustrian" },
      { kdSubFungsi: "12", kdUrusan: "3", kdBidang: "32", uraian: "Transmigrasi" },
    ],
  },
  {
    kdFungsi: "4",
    uraian: "Perlindungan Lingkungan Hidup",
    items: [
      { kdSubFungsi: "02", kdUrusan: "2", kdBidang: "11", uraian: "Lingkungan Hidup" },
    ],
  },
  {
    kdFungsi: "5",
    uraian: "Perumahan dan fasilitas umum",
    items: [
      { kdSubFungsi: "01", kdUrusan: "1", kdBidang: "03", uraian: "Pekerjaan Umum" },
      { kdSubFungsi: "02", kdUrusan: "1", kdBidang: "04", uraian: "Perumahan Rakyat Dan Kawasan Permukiman" },
    ],
  },
  {
    kdFungsi: "6",
    uraian: "Kesehatan",
    items: [
      { kdSubFungsi: "01", kdUrusan: "1", kdBidang: "02", uraian: "Kesehatan" },
      { kdSubFungsi: "02", kdUrusan: "2", kdBidang: "14", uraian: "Pengendalian Penduduk Dan Keluarga Berencana" },
    ],
  },
  {
    kdFungsi: "7",
    uraian: "Pariwisata",
    items: [
      { kdSubFungsi: "01", kdUrusan: "2", kdBidang: "22", uraian: "Kebudayaan" },
      { kdSubFungsi: "02", kdUrusan: "3", kdBidang: "26", uraian: "Pariwisata" },
    ],
  },
  {
    kdFungsi: "8",
    uraian: "Pendidikan",
    items: [
      { kdSubFungsi: "01", kdUrusan: "1", kdBidang: "01", uraian: "Pendidikan" },
      { kdSubFungsi: "02", kdUrusan: "2", kdBidang: "19", uraian: "Kepemudaan Dan Olahraga" },
      { kdSubFungsi: "03", kdUrusan: "2", kdBidang: "23", uraian: "Perpustakaan" },
    ],
  },
  {
    kdFungsi: "9",
    uraian: "Perlindungan Sosial",
    items: [
      { kdSubFungsi: "01", kdUrusan: "2", kdBidang: "12", uraian: "Administrasi Kependudukan Dan Pencatatan Sipil" },
      { kdSubFungsi: "02", kdUrusan: "2", kdBidang: "08", uraian: "Pemberdayaan Perempuan Dan Perlindungan Anak" },
      { kdSubFungsi: "04", kdUrusan: "1", kdBidang: "06", uraian: "Sosial" },
      { kdSubFungsi: "05", kdUrusan: "2", kdBidang: "09", uraian: "Pangan" },
    ],
  },
];

export function buildLampiran5Rows(
  opds: PerdaOpdItem[],
  drkaRows: PerdaDrkaRow[],
  selectedOpdId: string,
  _tahap: TahapAnggaran = "PENYUSUNAN"
): Lampiran5Row[] {
  const opdMap = new Map(opds.map((o) => [o.kd_skpd, o]));
  const selectedKdSkpd =
    selectedOpdId && selectedOpdId !== "ALL"
      ? opds.find((o) => o.id === selectedOpdId || o.kd_skpd === selectedOpdId)?.kd_skpd || selectedOpdId
      : null;

  const bidangTotals = new Map<
    string,
    { op: number; mod: number; btt: number; trf: number; opU: number; modU: number; bttU: number; trfU: number }
  >();

  for (const r of drkaRows) {
    if (selectedKdSkpd && r.kd_skpd !== selectedKdSkpd) continue;
    const kd = (r.kd_rek6 || "").trim();
    if (!kd.startsWith("5")) continue;
    const valM = getDrkaNilai(r, "PENYUSUNAN");
    const valU = getDrkaNilai(r, "PERUBAHAN");

    const { kd_urusan2 } = resolveBidangUrusan(r, opdMap);
    let t = bidangTotals.get(kd_urusan2);
    if (!t) {
      t = { op: 0, mod: 0, btt: 0, trf: 0, opU: 0, modU: 0, bttU: 0, trfU: 0 };
      bidangTotals.set(kd_urusan2, t);
    }

    if (kd.startsWith("5.1")) { t.op += valM; t.opU += valU; }
    else if (kd.startsWith("5.2")) { t.mod += valM; t.modU += valU; }
    else if (kd.startsWith("5.3")) { t.btt += valM; t.bttU += valU; }
    else if (kd.startsWith("5.4")) { t.trf += valM; t.trfU += valU; }
  }

  const rows: Lampiran5Row[] = [];

  for (const f of FUNGSI_STRUCTURE) {
    let fOp = 0, fMod = 0, fBtt = 0, fTrf = 0;
    let fOpU = 0, fModU = 0, fBttU = 0, fTrfU = 0;

    const childRows: Lampiran5Row[] = f.items.map((item) => {
      const kdUrusan2 = `${item.kdUrusan}.${item.kdBidang}`;
      const t = bidangTotals.get(kdUrusan2) || {
        op: 0, mod: 0, btt: 0, trf: 0,
        opU: 0, modU: 0, bttU: 0, trfU: 0,
      };
      fOp += t.op; fMod += t.mod; fBtt += t.btt; fTrf += t.trf;
      fOpU += t.opU; fModU += t.modU; fBttU += t.bttU; fTrfU += t.trfU;
      return {
        key: `${f.kdFungsi}-${item.kdSubFungsi}-${kdUrusan2}`,
        kdFungsi: f.kdFungsi,
        kdSubFungsi: item.kdSubFungsi,
        kdUrusan: item.kdUrusan,
        kdBidang: item.kdBidang,
        uraian: item.uraian,
        isFungsiHeader: false,
        operasi: t.op,
        modal: t.mod,
        btt: t.btt,
        transfer: t.trf,
        jumlah: t.op + t.mod + t.btt + t.trf,
        operasiPerubahan: t.opU,
        modalPerubahan: t.modU,
        bttPerubahan: t.bttU,
        transferPerubahan: t.trfU,
        jumlahPerubahan: t.opU + t.modU + t.bttU + t.trfU,
      };
    });

    rows.push({
      key: `f-${f.kdFungsi}`,
      kdFungsi: f.kdFungsi,
      kdSubFungsi: "",
      kdUrusan: "",
      kdBidang: "",
      uraian: f.uraian,
      isFungsiHeader: true,
      operasi: fOp,
      modal: fMod,
      btt: fBtt,
      transfer: fTrf,
      jumlah: fOp + fMod + fBtt + fTrf,
      operasiPerubahan: fOpU,
      modalPerubahan: fModU,
      bttPerubahan: fBttU,
      transferPerubahan: fTrfU,
      jumlahPerubahan: fOpU + fModU + fBttU + fTrfU,
    });
    rows.push(...childRows);
  }

  return rows;
}

