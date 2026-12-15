"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  Printer,
  FileText,
  Building2,
  Calendar,
  Search,
  RefreshCw,
  Layers,
  ChevronRight,
  SlidersHorizontal,
  ExternalLink,
  PieChart,
  Coins,
  ShieldCheck,
  HeartHandshake,
  BookOpenText,
  Users2,
  FileSpreadsheet,
  CheckCircle2,
  Lock,
} from "lucide-react";
import ActionBanner from "@/components/ui/ActionBanner";
import PaginationBar from "@/components/ui/PaginationBar";
import {
  formatAngkaPerda,
  escapeHtml,
  getDrkaNilai,
  buildLampiran1Rows,
  buildLampiran2Rows,
  buildLampiran3Data,
  buildLampiran4Rows,
  buildLampiran5Rows,
  type PerdaUrusanItem,
  type TahapAnggaran,
} from "@/modules/perencanaan/perda-reports";

interface OpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  singkatan?: string | null;
  kd_urusan?: string | null;
  nm_urusan?: string | null;
  kepalaNama?: string | null;
  kepalaNip?: string | null;
  kepalaJabatan?: string | null;
}

interface DrkaRow {
  id: string;
  tahunAnggaran: number;
  trskpdId: string;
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

interface DpoRow {
  id: string;
  tahunAnggaran: number;
  trdrkaId: string;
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
  kd_barang?: string | null;
  uraian: string;
  satuan: string;
  satuan_ubah?: string | null;
  volume: number;
  volume_ubah?: number | null;
  harga: number;
  harga_ubah?: number | null;
  total: number;
  total_ubah?: number | null;
  kd_sumdan?: string | null;
  catatan?: string | null;
  catatan_ubah?: string | null;
}

interface PejabatDaerahInfo {
  namaDaerah: string;
  ibuKota: string;
  bupatiNama: string;
  bupatiJabatan: string;
  sekdaNama: string;
  sekdaNip: string;
  sekdaPangkat: string;
  kepalaBpkpadNama: string;
  kepalaBpkpadNip: string;
  kepalaBpkpadPangkat: string;
  nomorPerda: string;
  tanggalPerda: string;
  nomorPerbup: string;
  tanggalPerbup: string;
}

type DokumenType =
  | "1_RINGKASAN_APBD"
  | "2_RINGKASAN_URUSAN_ORGANISASI"
  | "3_RINCIAN_APBD"
  | "4_REKAP_PROGRAM_KEGIATAN"
  | "5_KESELARASAN_FUNGSI";

interface DokumenMeta {
  id: DokumenType;
  no: number;
  kodeRomawi: string;
  judul: string;
  subJudulPerda: string;
  orientasi: "portrait" | "landscape";
  icon: any;
  color: string;
}

const DOKUMEN_CATALOG: DokumenMeta[] = [
  {
    id: "1_RINGKASAN_APBD",
    no: 1,
    kodeRomawi: "Lampiran I",
    judul: "Ringkasan APBD",
    subJudulPerda: "RINGKASAN APBD",
    orientasi: "portrait",
    icon: PieChart,
    color: "from-blue-600 to-indigo-700",
  },
  {
    id: "2_RINGKASAN_URUSAN_ORGANISASI",
    no: 2,
    kodeRomawi: "Lampiran II",
    judul: "Ringkasan APBD per Urusan & Organisasi",
    subJudulPerda:
      "RINGKASAN APBD MENURUT URUSAN PEMERINTAHAN DAERAH DAN ORGANISASI",
    orientasi: "landscape",
    icon: Building2,
    color: "from-emerald-600 to-teal-700",
  },
  {
    id: "3_RINCIAN_APBD",
    no: 3,
    kodeRomawi: "Lampiran III",
    judul: "Rincian APBD Menurut Urusan & Rekening",
    subJudulPerda:
      "RINCIAN APBD MENURUT URUSAN PEMERINTAHAN DAERAH, ORGANISASI, PROGRAM, KEGIATAN, SUB KEGIATAN, KELOMPOK, JENIS PENDAPATAN, BELANJA, DAN PEMBIAYAAN",
    orientasi: "landscape",
    icon: FileText,
    color: "from-amber-600 to-orange-700",
  },
  {
    id: "4_REKAP_PROGRAM_KEGIATAN",
    no: 4,
    kodeRomawi: "Lampiran IV",
    judul: "Rekapitulasi Belanja per Program & Kegiatan",
    subJudulPerda:
      "REKAPITULASI ANGGARAN BELANJA DAERAH MENURUT URUSAN PEMERINTAHAAN DAERAH, ORGANISASI, PROGRAM DAN KEGIATAN",
    orientasi: "landscape",
    icon: Layers,
    color: "from-purple-600 to-violet-700",
  },
  {
    id: "5_KESELARASAN_FUNGSI",
    no: 5,
    kodeRomawi: "Lampiran V",
    judul: "Rekap Belanja Keselarasan Urusan & Fungsi",
    subJudulPerda:
      "REKAPITULASI ANGGARAN BELANJA DAERAH UNTUK KESELARASAN DAN KETERPADUAN URUSAN PEMERINTAHAN DAERAH DAN FUNGSI DALAM RANGKA PENGELOLAAN KEUANGAN NEGARA",
    orientasi: "landscape",
    icon: Coins,
    color: "from-rose-600 to-red-700",
  },
];

function formatRupiah(val: number) {
  return "Rp " + Math.round(val || 0).toLocaleString("id-ID");
}

function formatAngkaTitik(val: number) {
  return Math.round(val || 0).toLocaleString("id-ID");
}

export default function CetakDokumenAnggaranPage() {
  const [tahun, setTahun] = useState<number>(() => new Date().getFullYear());
  const [tahap, setTahap] = useState<TahapAnggaran>("PENYUSUNAN");
  const [selectedOpdId, setSelectedOpdId] = useState<string>("ALL");
  const [activeDocId, setActiveDocId] =
    useState<DokumenType>("1_RINGKASAN_APBD");

  const [loading, setLoading] = useState(true);
  const [opds, setOpds] = useState<OpdItem[]>([]);
  const [drkaRows, setDrkaRows] = useState<DrkaRow[]>([]);
  const [dpoRows, setDpoRows] = useState<DpoRow[]>([]);
  const [urusanList, setUrusanList] = useState<PerdaUrusanItem[]>([]);
  const [rekeningNames, setRekeningNames] = useState<Record<string, string>>({});
  const [sumberDanaMap, setSumberDanaMap] = useState<Record<string, string>>({});
  const [pejabatInfo, setPejabatInfo] = useState<PejabatDaerahInfo>({
    namaDaerah: "",
    ibuKota: "",
    bupatiNama: "",
    bupatiJabatan: "",
    sekdaNama: "",
    sekdaPangkat: "",
    sekdaNip: "",
    kepalaBpkpadNama: "",
    kepalaBpkpadPangkat: "",
    kepalaBpkpadNip: "",
    nomorPerda: "",
    tanggalPerda: "",
    nomorPerbup: "",
    tanggalPerbup: "",
  });

  const [searchTable, setSearchTable] = useState("");
  const [tablePage, setTablePage] = useState(1);
  const [tableLimit, setTableLimit] = useState(15);

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const printIframeRef = useRef<HTMLIFrameElement | null>(null);

  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tahun: String(tahun),
      });
      if (selectedOpdId && selectedOpdId !== "ALL") {
        params.append("opdId", selectedOpdId);
      }
      const res = await fetch(`/api/perencanaan/dokumen-anggaran?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        if (json.data.tahun) {
          setTahun(json.data.tahun);
        }
        setOpds(json.data.opds || []);
        setDrkaRows(json.data.drkaRows || []);
        setDpoRows(json.data.dpoRows || []);
        setUrusanList(json.data.urusanList || []);
        setRekeningNames(json.data.rekeningNames || {});
        setSumberDanaMap(json.data.sumberDanaMap || {});
        if (json.data.pejabatInfo) {
          setPejabatInfo(json.data.pejabatInfo);
        }
      } else {
        setBanner({
          type: "error",
          message: json.message || "Gagal memuat data dokumen anggaran",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Kesalahan jaringan saat memuat data anggaran",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tahun, selectedOpdId]);

  // Lampiran III wajib memilih 1 OPD khusus; lampiran lainnya menampilkan semua OPD
  useEffect(() => {
    if (activeDocId === "3_RINCIAN_APBD") {
      if (selectedOpdId === "ALL" && opds.length > 0) {
        setSelectedOpdId(opds[0].id);
      }
    } else if (selectedOpdId !== "ALL") {
      setSelectedOpdId("ALL");
    }
  }, [activeDocId, selectedOpdId, opds]);

  const activeDocMeta = useMemo(
    () => DOKUMEN_CATALOG.find((d) => d.id === activeDocId)!,
    [activeDocId]
  );

  // =========================================================================
  // KALKULASI DATA UTAMA ANGGARAN
  // =========================================================================
  const apbdSummary = useMemo(() => {
    let pend = 0;
    let bel = 0;
    let pembiayaanMasuk = 0;
    let pembiayaanKeluar = 0;
    let pendPenyusunan = 0;
    let belPenyusunan = 0;
    let pembiayaanMasukPenyusunan = 0;
    let pembiayaanKeluarPenyusunan = 0;

    for (const r of drkaRows) {
      const kd = (r.kd_rek6 || "").trim();
      const val = getDrkaNilai(r, tahap);
      const valM = getDrkaNilai(r, "PENYUSUNAN");

      if (kd.startsWith("4")) {
        pend += val;
        pendPenyusunan += valM;
      } else if (kd.startsWith("5")) {
        bel += val;
        belPenyusunan += valM;
      } else if (kd.startsWith("6.2")) {
        pembiayaanKeluar += val;
        pembiayaanKeluarPenyusunan += valM;
      } else if (kd.startsWith("6")) {
        pembiayaanMasuk += val;
        pembiayaanMasukPenyusunan += valM;
      }
    }

    const surplus = pend - bel;
    const pembiayaanNetto = pembiayaanMasuk - pembiayaanKeluar;
    const silpa = surplus + pembiayaanNetto;
    const surplusPenyusunan = pendPenyusunan - belPenyusunan;
    const pembiayaanNettoPenyusunan = pembiayaanMasukPenyusunan - pembiayaanKeluarPenyusunan;
    const silpaPenyusunan = surplusPenyusunan + pembiayaanNettoPenyusunan;

    return {
      pend,
      bel,
      surplus,
      pembiayaanMasuk,
      pembiayaanKeluar,
      pembiayaanNetto,
      silpa,
      pembiayaanMasukPenyusunan,
      pembiayaanKeluarPenyusunan,
      pembiayaanNettoPenyusunan,
      silpaPenyusunan,
    };
  }, [drkaRows, tahap]);

  // Agregasi Baris Lampiran I, II, IV, V sesuai contoh folder PERDA
  const lampiran1Rows = useMemo(
    () => buildLampiran1Rows(drkaRows, tahap),
    [drkaRows, tahap]
  );

  const lampiran2Rows = useMemo(
    () => buildLampiran2Rows(opds, drkaRows, urusanList, selectedOpdId, tahap),
    [opds, drkaRows, urusanList, selectedOpdId, tahap]
  );

  const lampiran4Rows = useMemo(
    () => buildLampiran4Rows(opds, drkaRows, urusanList, selectedOpdId, tahap),
    [opds, drkaRows, urusanList, selectedOpdId, tahap]
  );

  const lampiran5Rows = useMemo(
    () => buildLampiran5Rows(opds, drkaRows, selectedOpdId, tahap),
    [opds, drkaRows, selectedOpdId, tahap]
  );

  const selectedOpdObj = useMemo(
    () => opds.find((o) => o.id === selectedOpdId || o.kd_skpd === selectedOpdId) || null,
    [opds, selectedOpdId]
  );

  const lampiran3Data = useMemo(
    () =>
      buildLampiran3Data(
        selectedOpdObj,
        drkaRows,
        dpoRows,
        urusanList,
        rekeningNames,
        sumberDanaMap,
        tahap
      ),
    [selectedOpdObj, drkaRows, dpoRows, urusanList, rekeningNames, sumberDanaMap, tahap]
  );

  // Filter Baris Tabel yang Aktif
  const activeTableData = useMemo(() => {
    const q = searchTable.toLowerCase().trim();

    if (activeDocId === "1_RINGKASAN_APBD") {
      return lampiran1Rows.filter(
        (r) =>
          !q ||
          (r.level !== "spacer" &&
            (r.kode.toLowerCase().includes(q) ||
              r.uraian.toLowerCase().includes(q)))
      );
    }
    if (activeDocId === "2_RINGKASAN_URUSAN_ORGANISASI") {
      return lampiran2Rows.filter(
        (r) =>
          !q ||
          r.kode.toLowerCase().includes(q) ||
          r.uraian.toLowerCase().includes(q)
      );
    }
    if (activeDocId === "4_REKAP_PROGRAM_KEGIATAN") {
      return lampiran4Rows.filter(
        (r) =>
          !q ||
          r.kode.toLowerCase().includes(q) ||
          r.uraian.toLowerCase().includes(q)
      );
    }
    if (activeDocId === "5_KESELARASAN_FUNGSI") {
      return lampiran5Rows.filter(
        (r) =>
          !q ||
          `${r.kdFungsi}.${r.kdSubFungsi}.${r.kdUrusan}.${r.kdBidang}`
            .toLowerCase()
            .includes(q) ||
          r.uraian.toLowerCase().includes(q)
      );
    }
    if (activeDocId === "3_RINCIAN_APBD") {
      return lampiran3Data.rows.filter(
        (r) =>
          !q ||
          (!r.isSpacer &&
            (r.codes.join(".").toLowerCase().includes(q) ||
              r.uraian.toLowerCase().includes(q) ||
              r.penjelasan.toLowerCase().includes(q) ||
              r.keterangan.toLowerCase().includes(q)))
      );
    }
    // Fallback general table view
    return drkaRows.filter(
      (r) =>
        !q ||
        r.kd_skpd.toLowerCase().includes(q) ||
        r.nm_skpd.toLowerCase().includes(q) ||
        r.kd_rek6.toLowerCase().includes(q) ||
        r.nm_rek6.toLowerCase().includes(q)
    );
  }, [
    activeDocId,
    searchTable,
    lampiran1Rows,
    lampiran2Rows,
    lampiran3Data,
    lampiran4Rows,
    lampiran5Rows,
    drkaRows,
  ]);

  const totalPages = Math.max(1, Math.ceil(activeTableData.length / tableLimit));
  const safePage = Math.min(tablePage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * tableLimit;
    return activeTableData.slice(start, start + tableLimit);
  }, [activeTableData, safePage, tableLimit]);

  // =========================================================================
  // GENERATOR HTML LAPORAN PERSIS SESUAI FOLDER "PERDA"
  // =========================================================================
  const generatePerda2025ReportHtml = (): string => {
    const isPerubahan = tahap === "PERUBAHAN";
    const isLandscape = activeDocMeta.orientasi === "landscape" || isPerubahan;
    const pageSize = isLandscape ? "A4 landscape" : "A4 portrait";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const logoUrl = `${origin}/logo_tapsel.png`;

    let tableHeaders = "";
    let tableRows = "";

    if (activeDocId === "1_RINGKASAN_APBD") {
      tableHeaders = isPerubahan
        ? `
        <tr>
          <th rowspan="2" style="width: 75px;">NOMOR<br/>URUT</th>
          <th rowspan="2">URAIAN</th>
          <th colspan="2">JUMLAH</th>
          <th colspan="2">Bertambah /(Berkurang)</th>
        </tr>
        <tr>
          <th style="width: 130px;">Sebelum<br/>Perubahan</th>
          <th style="width: 130px;">Setelah<br/>Perubahan</th>
          <th style="width: 130px;">Rp</th>
          <th style="width: 70px;">%</th>
        </tr>
        <tr style="font-size: 8.5pt;">
          <th>1</th>
          <th>2</th>
          <th>3</th>
          <th>4</th>
          <th>5</th>
          <th>6</th>
        </tr>
      `
        : `
        <tr>
          <th style="width: 95px;">NOMOR<br/>URUT</th>
          <th>URAIAN</th>
          <th style="width: 175px;">JUMLAH<br/>(Rp)</th>
        </tr>
        <tr style="font-size: 8.5pt;">
          <th>1</th>
          <th>2</th>
          <th>3</th>
        </tr>
      `;
      tableRows = lampiran1Rows
        .map((r) => {
          if (r.level === "spacer") {
            return isPerubahan
              ? `<tr><td style="height: 14px;">&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>`
              : `<tr><td style="height: 14px;">&nbsp;</td><td></td><td></td></tr>`;
          }
          const isBold = r.level === 1 || r.level === 2 || r.level === "total";
          if (isPerubahan) {
            const hasVal = r.jumlah !== null && r.jumlahPerubahan !== null;
            const sebelum = r.jumlah || 0;
            const setelah = r.jumlahPerubahan || 0;
            const selisih = setelah - sebelum;
            const persen =
              sebelum !== 0
                ? (selisih / Math.abs(sebelum)) * 100
                : setelah !== 0
                  ? 100
                  : 0;
            return `
        <tr style="font-weight: ${isBold ? "bold" : "normal"};">
          <td>${escapeHtml(r.kode)}</td>
          <td>${escapeHtml(r.uraian)}</td>
          <td style="text-align: right;">${!hasVal ? "" : formatAngkaPerda(sebelum)}</td>
          <td style="text-align: right;">${!hasVal ? "" : formatAngkaPerda(setelah)}</td>
          <td style="text-align: right;">${!hasVal ? "" : formatAngkaPerda(selisih)}</td>
          <td style="text-align: right;">${!hasVal ? "" : formatAngkaPerda(persen)}</td>
        </tr>
      `;
          }
          return `
        <tr style="font-weight: ${isBold ? "bold" : "normal"};">
          <td>${escapeHtml(r.kode)}</td>
          <td>${escapeHtml(r.uraian)}</td>
          <td style="text-align: right;">${r.jumlah === null ? "" : formatAngkaPerda(r.jumlah)}</td>
        </tr>
      `;
        })
        .join("");
    } else if (activeDocId === "2_RINGKASAN_URUSAN_ORGANISASI") {
      const topRow = lampiran2Rows[0] || {
        pendapatan: 0,
        belanjaTidakLangsung: 0,
        belanjaLangsung: 0,
        jumlahBelanja: 0,
        pendapatanPerubahan: 0,
        belanjaTidakLangsungPerubahan: 0,
        belanjaLangsungPerubahan: 0,
        jumlahBelanjaPerubahan: 0,
      };
      const surplusM = topRow.pendapatan - topRow.jumlahBelanja;
      const surplusU = topRow.pendapatanPerubahan - topRow.jumlahBelanjaPerubahan;

      if (isPerubahan) {
        tableHeaders = `
          <tr>
            <th rowspan="3" style="width: 95px;">KODE</th>
            <th rowspan="3">URAIAN</th>
            <th colspan="2">PENDAPATAN</th>
            <th colspan="6">BELANJA (Rp)</th>
          </tr>
          <tr>
            <th rowspan="2" style="width: 105px;">Penyusunan</th>
            <th rowspan="2" style="width: 105px;">Perubahan</th>
            <th colspan="3">Penyusunan</th>
            <th colspan="3">Perubahan</th>
          </tr>
          <tr style="font-size: 7.5pt;">
            <th style="width: 95px;">BELANJA<br/>TIDAK<br/>LANGSUNG</th>
            <th style="width: 95px;">BELANJA<br/>LANGSUNG</th>
            <th style="width: 100px;">JUMLAH</th>
            <th style="width: 95px;">BELANJA<br/>TIDAK<br/>LANGSUNG</th>
            <th style="width: 95px;">BELANJA<br/>LANGSUNG</th>
            <th style="width: 100px;">JUMLAH</th>
          </tr>
          <tr style="font-size: 8pt;">
            <th>1</th><th>2</th><th>3</th><th></th><th>4</th><th>5</th><th>6</th><th>4</th><th>5</th><th>6</th>
          </tr>
        `;
        tableRows = lampiran2Rows
          .map((r) => {
            const isBold = r.level === 0 || r.level === 1 || r.level === 2;
            return `
          <tr style="font-weight: ${isBold ? "bold" : "normal"};">
            <td>${escapeHtml(r.kode)}</td>
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.pendapatan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.pendapatanPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.belanjaTidakLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.belanjaLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlahBelanja)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.belanjaTidakLangsungPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.belanjaLangsungPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlahBelanjaPerubahan)}</td>
          </tr>
        `;
          })
          .join("");
        tableRows += `
          <tr style="font-weight: bold;">
            <td></td>
            <td>JUMLAH</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.pendapatan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.pendapatanPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.belanjaTidakLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.belanjaLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.jumlahBelanja)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.belanjaTidakLangsungPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.belanjaLangsungPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.jumlahBelanjaPerubahan)}</td>
          </tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td>SURPLUS/(DEFISIT)</td>
            <td colspan="4"></td>
            <td style="text-align: right;">${formatAngkaPerda(surplusM)}</td>
            <td colspan="2"></td>
            <td style="text-align: right;">${formatAngkaPerda(surplusU)}</td>
          </tr>
          <tr><td colspan="10" style="height: 12px;">&nbsp;</td></tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td>PEMBIAYAAN</td>
            <td colspan="2" style="text-align: center;">Penerimaan Pembiayaan</td>
            <td colspan="2" style="text-align: center;">Pengeluaran Pembiayaan</td>
            <td colspan="2" style="text-align: center;">Jumlah Netto</td>
            <td colspan="2" style="text-align: center;">SILPA</td>
          </tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td>Penyusunan</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanMasukPenyusunan)}</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanKeluarPenyusunan)}</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanNettoPenyusunan)}</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.silpaPenyusunan)}</td>
          </tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td>Perubahan</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanMasuk)}</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanKeluar)}</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanNetto)}</td>
            <td colspan="2" style="text-align: right;">${formatAngkaPerda(apbdSummary.silpa)}</td>
          </tr>
        `;
      } else {
        tableHeaders = `
          <tr>
            <th rowspan="2" style="width: 120px;">KODE</th>
            <th rowspan="2">URAIAN</th>
            <th rowspan="2" style="width: 125px;">PENDAPATAN<br/>(Rp)</th>
            <th colspan="3">BELANJA (Rp)</th>
          </tr>
          <tr>
            <th style="width: 120px;">BELANJA<br/>TIDAK<br/>LANGSUNG</th>
            <th style="width: 120px;">BELANJA<br/>LANGSUNG</th>
            <th style="width: 125px;">JUMLAH</th>
          </tr>
          <tr style="font-size: 8.5pt;">
            <th>1</th>
            <th>2</th>
            <th>3</th>
            <th>4</th>
            <th>5</th>
            <th>6</th>
          </tr>
        `;
        tableRows = lampiran2Rows
          .map((r) => {
            const isBold = r.level === 0 || r.level === 1 || r.level === 2;
            return `
          <tr style="font-weight: ${isBold ? "bold" : "normal"};">
            <td>${escapeHtml(r.kode)}</td>
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.pendapatan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.belanjaTidakLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.belanjaLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlahBelanja)}</td>
          </tr>
        `;
          })
          .join("");

        tableRows += `
          <tr style="font-weight: bold;">
            <td></td>
            <td>JUMLAH</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.pendapatan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.belanjaTidakLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.belanjaLangsung)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.jumlahBelanja)}</td>
          </tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td>SURPLUS/(DEFISIT)</td>
            <td colspan="3"></td>
            <td style="text-align: right;">${formatAngkaPerda(surplusM)}</td>
          </tr>
          <tr><td colspan="6" style="height: 12px;">&nbsp;</td></tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td>PEMBIAYAAN</td>
            <td style="text-align: center;">Penerimaan<br/>Pembiayaan</td>
            <td style="text-align: center;">Pengeluaran<br/>Pembiayaan</td>
            <td style="text-align: center;">Jumlah<br/>Netto</td>
            <td style="text-align: center;">SILPA</td>
          </tr>
          <tr style="font-weight: bold;">
            <td></td>
            <td></td>
            <td style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanMasuk)}</td>
            <td style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanKeluar)}</td>
            <td style="text-align: right;">${formatAngkaPerda(apbdSummary.pembiayaanNetto)}</td>
            <td style="text-align: right;">${formatAngkaPerda(apbdSummary.silpa)}</td>
          </tr>
        `;
      }
    } else if (activeDocId === "4_REKAP_PROGRAM_KEGIATAN") {
      const topRow = lampiran4Rows[0] || {
        pegawai: 0,
        barangJasa: 0,
        modal: 0,
        jumlah: 0,
        pegawaiPerubahan: 0,
        barangJasaPerubahan: 0,
        modalPerubahan: 0,
        jumlahPerubahan: 0,
      };
      if (isPerubahan) {
        tableHeaders = `
          <tr>
            <th rowspan="3" style="width: 135px;">KODE</th>
            <th rowspan="3">URAIAN, URUSAN, ORGANISASI<br/>PROGRAM DAN KEGIATAN</th>
            <th colspan="8">BELANJA LANGSUNG (Rp)</th>
          </tr>
          <tr>
            <th colspan="4">Penyusunan</th>
            <th colspan="4">Perubahan</th>
          </tr>
          <tr style="font-size: 7.5pt;">
            <th style="width: 85px;">BELANJA<br/>PEGAWAI</th>
            <th style="width: 85px;">BELANJA<br/>BARANG DAN<br/>JASA</th>
            <th style="width: 85px;">BELANJA<br/>MODAL</th>
            <th style="width: 90px;">JUMLAH</th>
            <th style="width: 85px;">BELANJA<br/>PEGAWAI</th>
            <th style="width: 85px;">BELANJA<br/>BARANG DAN<br/>JASA</th>
            <th style="width: 85px;">BELANJA<br/>MODAL</th>
            <th style="width: 90px;">JUMLAH</th>
          </tr>
          <tr style="font-size: 8pt;">
            <th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>3</th><th>4</th><th>5</th><th>6</th>
          </tr>
        `;
        tableRows = lampiran4Rows
          .map((r) => {
            const isBold = r.level <= 4;
            return `
          <tr style="font-weight: ${isBold ? "bold" : "normal"};">
            <td>${escapeHtml(r.kode)}</td>
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.pegawai)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.barangJasa)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.modal)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlah)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.pegawaiPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.barangJasaPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.modalPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlahPerubahan)}</td>
          </tr>
        `;
          })
          .join("");
        tableRows += `
          <tr style="font-weight: bold;">
            <td></td>
            <td>JUMLAH</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.pegawai)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.barangJasa)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.modal)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.jumlah)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.pegawaiPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.barangJasaPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.modalPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.jumlahPerubahan)}</td>
          </tr>
        `;
      } else {
        tableHeaders = `
          <tr>
            <th rowspan="2" style="width: 175px;">KODE</th>
            <th rowspan="2">URAIAN, URUSAN, ORGANISASI<br/>PROGRAM DAN KEGIATAN</th>
            <th colspan="4">BELANJA LANGSUNG (Rp)</th>
          </tr>
          <tr>
            <th style="width: 105px;">BELANJA<br/>PEGAWAI</th>
            <th style="width: 105px;">BELANJA<br/>BARANG DAN<br/>JASA</th>
            <th style="width: 105px;">BELANJA<br/>MODAL</th>
            <th style="width: 115px;">JUMLAH</th>
          </tr>
          <tr style="font-size: 8.5pt;">
            <th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th>
          </tr>
        `;
        tableRows = lampiran4Rows
          .map((r) => {
            const isBold = r.level <= 4;
            return `
          <tr style="font-weight: ${isBold ? "bold" : "normal"};">
            <td>${escapeHtml(r.kode)}</td>
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.pegawai)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.barangJasa)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.modal)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlah)}</td>
          </tr>
        `;
          })
          .join("");
        tableRows += `
          <tr style="font-weight: bold;">
            <td></td>
            <td>JUMLAH</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.pegawai)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.barangJasa)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.modal)}</td>
            <td style="text-align: right;">${formatAngkaPerda(topRow.jumlah)}</td>
          </tr>
        `;
      }
    } else if (activeDocId === "5_KESELARASAN_FUNGSI") {
      const totals = lampiran5Rows.reduce(
        (acc, r) => {
          if (r.isFungsiHeader) {
            acc.op += r.operasi;
            acc.mod += r.modal;
            acc.btt += r.btt;
            acc.trf += r.transfer;
            acc.jml += r.jumlah;
            acc.opU += r.operasiPerubahan;
            acc.modU += r.modalPerubahan;
            acc.bttU += r.bttPerubahan;
            acc.trfU += r.transferPerubahan;
            acc.jmlU += r.jumlahPerubahan;
          }
          return acc;
        },
        { op: 0, mod: 0, btt: 0, trf: 0, jml: 0, opU: 0, modU: 0, bttU: 0, trfU: 0, jmlU: 0 }
      );
      if (isPerubahan) {
        tableHeaders = `
          <tr>
            <th rowspan="3" colspan="4" style="width: 82px;">KODE</th>
            <th rowspan="3">URAIAN</th>
            <th colspan="10">KELOMPOK BELANJA</th>
          </tr>
          <tr>
            <th colspan="5">Penyusunan</th>
            <th colspan="5">Perubahan</th>
          </tr>
          <tr style="font-size: 7pt;">
            <th style="width: 78px;">OPERASI</th>
            <th style="width: 78px;">MODAL</th>
            <th style="width: 70px;">TIDAK<br/>TERDUGA</th>
            <th style="width: 78px;">TRANSFER</th>
            <th style="width: 82px;">JUMLAH</th>
            <th style="width: 78px;">OPERASI</th>
            <th style="width: 78px;">MODAL</th>
            <th style="width: 70px;">TIDAK<br/>TERDUGA</th>
            <th style="width: 78px;">TRANSFER</th>
            <th style="width: 82px;">JUMLAH</th>
          </tr>
          <tr style="font-size: 7.5pt;">
            <th colspan="4">1</th>
            <th>2</th>
            <th>3</th><th>4</th><th>5</th><th>6</th><th>7 = (3+4+5+6)</th>
            <th>8</th><th>9</th><th>10</th><th>11</th><th>12 = (8+9+10+11)</th>
          </tr>
        `;
        tableRows = lampiran5Rows
          .map(
            (r) => `
          <tr style="font-weight: ${r.isFungsiHeader ? "bold" : "normal"}; font-size: 7.5pt;">
            <td style="width: 18px; text-align: center;">${escapeHtml(r.kdFungsi)}</td>
            <td style="width: 20px; text-align: center;">${escapeHtml(r.kdSubFungsi)}</td>
            <td style="width: 18px; text-align: center;">${escapeHtml(r.kdUrusan)}</td>
            <td style="width: 22px; text-align: center;">${escapeHtml(r.kdBidang)}</td>
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.operasi)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.modal)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.btt)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.transfer)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlah)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.operasiPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.modalPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.bttPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.transferPerubahan)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlahPerubahan)}</td>
          </tr>
        `
          )
          .join("");
        tableRows += `
          <tr style="font-weight: bold; font-size: 7.5pt;">
            <td colspan="4"></td>
            <td style="text-align: center;">JUMLAH</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.op)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.mod)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.btt)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.trf)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.jml)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.opU)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.modU)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.bttU)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.trfU)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.jmlU)}</td>
          </tr>
        `;
      } else {
        tableHeaders = `
          <tr>
            <th rowspan="2" colspan="4" style="width: 105px;">KODE</th>
            <th rowspan="2">URAIAN</th>
            <th colspan="4">KELOMPOK BELANJA</th>
            <th rowspan="2" style="width: 120px;">JUMLAH</th>
          </tr>
          <tr>
            <th style="width: 115px;">OPERASI</th>
            <th style="width: 115px;">MODAL</th>
            <th style="width: 105px;">TIDAK<br/>TERDUGA</th>
            <th style="width: 115px;">TRANSFER</th>
          </tr>
          <tr style="font-size: 8.5pt;">
            <th colspan="4">1</th>
            <th>2</th>
            <th>3</th>
            <th>4</th>
            <th>5</th>
            <th>6</th>
            <th>7</th>
          </tr>
        `;
        tableRows = lampiran5Rows
          .map(
            (r) => `
          <tr style="font-weight: ${r.isFungsiHeader ? "bold" : "normal"};">
            <td style="width: 24px; text-align: center;">${escapeHtml(r.kdFungsi)}</td>
            <td style="width: 26px; text-align: center;">${escapeHtml(r.kdSubFungsi)}</td>
            <td style="width: 24px; text-align: center;">${escapeHtml(r.kdUrusan)}</td>
            <td style="width: 28px; text-align: center;">${escapeHtml(r.kdBidang)}</td>
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.operasi)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.modal)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.btt)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.transfer)}</td>
            <td style="text-align: right;">${formatAngkaPerda(r.jumlah)}</td>
          </tr>
        `
          )
          .join("");
        tableRows += `
          <tr style="font-weight: bold;">
            <td colspan="4"></td>
            <td style="text-align: center;">JUMLAH</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.op)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.mod)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.btt)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.trf)}</td>
            <td style="text-align: right;">${formatAngkaPerda(totals.jml)}</td>
          </tr>
        `;
      }
    } else if (activeDocId === "3_RINCIAN_APBD") {
      if (isPerubahan) {
        tableHeaders = `
          <tr>
            <th colspan="12" style="width: 240px;">Kode Rekening</th>
            <th>Uraian</th>
            <th style="width: 95px;">Sebelum<br/>Perubahan</th>
            <th style="width: 95px;">Setelah<br/>Perubahan</th>
            <th style="width: 95px;">Bertambah/<br/>(Berkurang)</th>
            <th style="width: 85px;">Penjelasan</th>
            <th style="width: 85px;">Keterangan</th>
          </tr>
        `;
      } else {
        tableHeaders = `
          <tr>
            <th colspan="12" style="width: 240px;">Kode Rekening</th>
            <th>Uraian</th>
            <th style="width: 115px;">Jumlah (Rp)</th>
            <th style="width: 100px;">Penjelasan</th>
            <th style="width: 100px;">Keterangan</th>
          </tr>
        `;
      }

      tableRows = lampiran3Data.rows
        .map((r) => {
          if (r.isSpacer) {
            return `<tr><td colspan="${isPerubahan ? 18 : 16}" style="height: 10px;">&nbsp;</td></tr>`;
          }
          if (r.isSummary) {
            return isPerubahan
              ? `
          <tr style="font-weight: bold; font-size: 7.5pt;">
            <td colspan="12"></td>
            <td style="text-align: center;">${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${r.sebelum === null ? "" : formatAngkaPerda(r.sebelum)}</td>
            <td style="text-align: right;">${r.setelah === null ? "" : formatAngkaPerda(r.setelah)}</td>
            <td style="text-align: right;">${r.selisih === null ? "" : formatAngkaPerda(r.selisih)}</td>
            <td></td>
            <td></td>
          </tr>
        `
              : `
          <tr style="font-weight: bold; font-size: 7.5pt;">
            <td colspan="12"></td>
            <td style="text-align: center;">${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${r.sebelum === null ? "" : formatAngkaPerda(r.sebelum)}</td>
            <td></td>
            <td></td>
          </tr>
        `;
          }
          const codeCells = r.codes
            .map(
              (c, i) =>
                `<td style="text-align: center; font-size: 7pt; padding: 2px; ${i === 2 ? "white-space: nowrap;" : ""}">${escapeHtml(c)}</td>`
            )
            .join("");
          return isPerubahan
            ? `
          <tr style="font-weight: ${r.isBold ? "bold" : "normal"}; font-size: 7.5pt;">
            ${codeCells}
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${r.sebelum === null ? "" : formatAngkaPerda(r.sebelum)}</td>
            <td style="text-align: right;">${r.setelah === null ? "" : formatAngkaPerda(r.setelah)}</td>
            <td style="text-align: right;">${r.selisih === null ? "" : formatAngkaPerda(r.selisih)}</td>
            <td style="font-size: 7pt;">${escapeHtml(r.penjelasan)}</td>
            <td style="font-size: 7pt;">${escapeHtml(r.keterangan)}</td>
          </tr>
        `
            : `
          <tr style="font-weight: ${r.isBold ? "bold" : "normal"}; font-size: 7.5pt;">
            ${codeCells}
            <td>${escapeHtml(r.uraian)}</td>
            <td style="text-align: right;">${r.sebelum === null ? "" : formatAngkaPerda(r.sebelum)}</td>
            <td style="font-size: 7pt;">${escapeHtml(r.penjelasan)}</td>
            <td style="font-size: 7pt;">${escapeHtml(r.keterangan)}</td>
          </tr>
        `;
        })
        .join("");
    } else {
      // Format Rincian Lampiran III & Default
      tableHeaders = isPerubahan
        ? `
        <tr>
          <th rowspan="2" style="width: 140px;">KODE REKENING</th>
          <th rowspan="2">URAIAN</th>
          <th colspan="2">JUMLAH (Rp)</th>
          <th rowspan="2" style="width: 170px;">DASAR HUKUM</th>
        </tr>
        <tr>
          <th style="width: 130px;">PENYUSUNAN</th>
          <th style="width: 130px;">PERUBAHAN</th>
        </tr>
        <tr style="font-size: 8.5pt;">
          <th>1</th>
          <th>2</th>
          <th>3</th>
          <th>4</th>
          <th>5</th>
        </tr>
      `
        : `
        <tr>
          <th style="width: 140px;">KODE REKENING</th>
          <th>URAIAN</th>
          <th style="width: 170px;">JUMLAH (Rp)</th>
          <th style="width: 190px;">DASAR HUKUM</th>
        </tr>
        <tr style="font-size: 8.5pt;">
          <th>1</th>
          <th>2</th>
          <th>3</th>
          <th>4</th>
        </tr>
      `;
      tableRows = drkaRows
        .slice(0, 500)
        .map((r) =>
          isPerubahan
            ? `
        <tr>
          <td>${escapeHtml(r.kd_rek6)}</td>
          <td><strong>${escapeHtml(r.nm_skpd)}</strong><br/>${escapeHtml(r.nm_rek6)}</td>
          <td style="text-align: right;">${formatAngkaPerda(getDrkaNilai(r, "PENYUSUNAN"))}</td>
          <td style="text-align: right; font-weight: bold;">${formatAngkaPerda(getDrkaNilai(r, "PERUBAHAN"))}</td>
          <td style="font-size: 8.5pt;">Peraturan Bupati tentang Penjabaran APBD-P TA ${tahun}</td>
        </tr>
      `
            : `
        <tr>
          <td>${escapeHtml(r.kd_rek6)}</td>
          <td><strong>${escapeHtml(r.nm_skpd)}</strong><br/>${escapeHtml(r.nm_rek6)}</td>
          <td style="text-align: right; font-weight: bold;">${formatAngkaPerda(getDrkaNilai(r, "PENYUSUNAN"))}</td>
          <td style="font-size: 8.5pt;">Peraturan Bupati tentang Penjabaran APBD TA ${tahun}</td>
        </tr>
      `
        )
        .join("");
    }

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${activeDocMeta.kodeRomawi} - ${activeDocMeta.judul} TA ${tahun}</title>
  <style>
    @page {
      size: ${pageSize};
      margin: 12mm 14mm 14mm 14mm;
    }
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: ${isLandscape ? "8.5pt" : "9.5pt"};
      line-height: 1.25;
      color: #000;
      background: #fff;
      margin: 0;
      padding: 0;
    }
    /* KOP KANAN ATAS SESUAI CONTOH FOLDER PERDA */
    .top-meta-container {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 6px;
    }
    .top-meta-table {
      font-size: 8.5pt;
      line-height: 1.3;
      border-collapse: collapse;
    }
    .top-meta-table td {
      border: none;
      padding: 0 3px;
      vertical-align: top;
    }
    .header-with-logo {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      min-height: 60px;
      margin-bottom: 10px;
    }
    .header-logo {
      position: absolute;
      left: ${isLandscape ? "42px" : "18px"};
      top: 0;
      height: 58px;
      width: auto;
    }
    .center-header {
      text-align: center;
      padding: 0 ${isLandscape ? "110px" : "80px"};
    }
    .header-region {
      font-weight: bold;
      font-size: 11pt;
      letter-spacing: 0.3px;
    }
    .header-doc-title {
      font-weight: bold;
      font-size: 10.5pt;
      text-transform: uppercase;
      margin-top: 2px;
      line-height: 1.25;
    }
    .header-year {
      font-weight: bold;
      font-size: 10.5pt;
      margin-top: 2px;
    }
    table.perda-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: ${isLandscape ? "8pt" : "9pt"};
    }
    table.perda-table th, table.perda-table td {
      border: 1px solid #000;
      padding: 3px 5px;
      vertical-align: top;
    }
    table.perda-table thead th {
      background: #fff;
      font-weight: bold;
      text-align: center;
      vertical-align: middle;
    }
    .ttd-wrap {
      margin-top: 20px;
      display: flex;
      justify-content: flex-end;
      page-break-inside: avoid;
    }
    .ttd-box {
      width: 280px;
      text-align: center;
      font-size: 9.5pt;
    }
    .perda-footer {
      margin-top: 16px;
      display: flex;
      justify-content: space-between;
      font-size: 8.5pt;
      font-style: italic;
    }
  </style>
</head>
<body>
  <!-- KOP KANAN ATAS FORMAT RESMI PERDA -->
  <div class="top-meta-container">
    <table class="top-meta-table">
      <tr>
        <td style="font-weight: bold; text-align: right;">${escapeHtml(activeDocMeta.kodeRomawi)}</td>
        <td>:</td>
        <td style="font-weight: bold;">PERATURAN DAERAH</td>
      </tr>
      <tr>
        <td style="text-align: right;">Nomor</td>
        <td>:</td>
        <td>${escapeHtml(pejabatInfo.nomorPerda)}</td>
      </tr>
      <tr>
        <td style="text-align: right;">Tanggal</td>
        <td>:</td>
        <td>${escapeHtml(pejabatInfo.tanggalPerda)}</td>
      </tr>
    </table>
  </div>

  <!-- LOGO & JUDUL DOKUMEN TENGAH -->
  <div class="header-with-logo">
    <img src="${logoUrl}" alt="Logo" class="header-logo" onerror="this.style.display='none'" />
    <div class="center-header">
      <div class="header-region">PEMERINTAH ${escapeHtml(pejabatInfo.namaDaerah)}</div>
      <div class="header-doc-title">${escapeHtml(activeDocMeta.subJudulPerda)}</div>
      <div class="header-year">TAHUN ANGGARAN ${tahun}</div>
    </div>
  </div>

  ${activeDocId === "3_RINCIAN_APBD"
        ? `<table style="width: 100%; border-collapse: collapse; margin-bottom: 6px; font-size: 8.5pt;">
          <tr><td style="width: 150px; border: none; padding: 1px 0;">Urusan Pemerintahan</td><td style="width: 12px; border: none; padding: 1px 0;">:</td><td style="border: none; padding: 1px 0; font-weight: bold;">${escapeHtml(lampiran3Data.urusanLabel)}</td></tr>
          <tr><td style="border: none; padding: 1px 0;">Organisasi</td><td style="border: none; padding: 1px 0;">:</td><td style="border: none; padding: 1px 0; font-weight: bold;">${escapeHtml(lampiran3Data.organisasiLabel)}</td></tr>
        </table>`
        : ""
      }

  <!-- TABEL LAPORAN RESMI -->
  <table class="perda-table">
    <thead>
      ${tableHeaders}
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>

  <!-- TANDA TANGAN BUPATI -->
  <div class="ttd-wrap">
    <div class="ttd-box">
      <div style="font-weight: bold;">${escapeHtml(pejabatInfo.bupatiJabatan)},</div>
      <div style="height: 58px;"></div>
      <div style="font-weight: bold;">${escapeHtml(pejabatInfo.bupatiNama)}</div>
    </div>
  </div>

  <div class="perda-footer">
    <span>Peraturan Daerah ${escapeHtml(activeDocMeta.kodeRomawi)} TA. ${tahun}</span>
  </div>
</body>
</html>`;
  };

  const handlePrint = () => {
    const iframe = printIframeRef.current;
    if (iframe?.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }
  };

  const handleOpenNewTab = () => {
    const html = generatePerda2025ReportHtml();
    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.focus();
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <ActionBanner feedback={banner} onDismiss={() => setBanner(null)} />
      )}

      {/* HEADER UTAMA & FILTER ANGGARAN */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#46090E] via-[#991B1B] to-amber-400" />
        <div className="relative p-5 sm:p-6 space-y-5">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
            <div className="flex items-start gap-3">
              <div className="shrink-0 rounded-2xl bg-gradient-to-br from-[#46090E] to-[#991B1B] p-3.5 text-white shadow-lg shadow-red-950/15">
                <Printer className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7F1D1D]">Dokumen resmi</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600">TA {tahun}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">Cetak Dokumen Anggaran</h1>
                <p className="mt-1 max-w-2xl text-xs sm:text-sm text-slate-500">Pengelolaan pratinjau dan pencetakan lampiran Peraturan Daerah tentang APBD.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 shadow-inner">
                <button type="button" onClick={() => { setTahap("PENYUSUNAN"); setTablePage(1); }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${tahap === "PENYUSUNAN" ? "bg-[#5E0E14] text-white shadow" : "text-slate-600 hover:bg-white hover:text-slate-900"}`}>
                  Penyusunan
                </button>
                <button type="button" onClick={() => { setTahap("PERUBAHAN"); setTablePage(1); }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition-all cursor-pointer ${tahap === "PERUBAHAN" ? "bg-[#5E0E14] text-white shadow" : "text-slate-600 hover:bg-white hover:text-slate-900"}`}>
                  Perubahan
                </button>
              </div>
              <button type="button" onClick={() => setShowConfigModal(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-[#991B1B]/30 hover:bg-red-50 hover:text-[#7F1D1D] cursor-pointer"
                title="Atur pejabat penandatangan dan nomor Perda">
                <SlidersHorizontal className="h-4 w-4" /> Parameter Cetak
              </button>
              <button type="button" onClick={fetchData} disabled={loading}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-[#7F1D1D] disabled:opacity-50 cursor-pointer"
                title="Segarkan data">
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="group rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4 transition hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-center justify-between"><span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Pendapatan Daerah</span><span className="rounded-xl bg-blue-100 p-2 text-blue-700"><PieChart className="h-4 w-4" /></span></div>
              <div className="mt-3 truncate text-base font-black tabular-nums text-blue-950">{formatRupiah(apbdSummary.pend)}</div>
              <p className="mt-1 text-[10px] text-blue-700/70">Total anggaran pendapatan</p>
            </div>
            <div className="group rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 transition hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-center justify-between"><span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Belanja Daerah</span><span className="rounded-xl bg-emerald-100 p-2 text-emerald-700"><Coins className="h-4 w-4" /></span></div>
              <div className="mt-3 truncate text-base font-black tabular-nums text-emerald-950">{formatRupiah(apbdSummary.bel)}</div>
              <p className="mt-1 text-[10px] text-emerald-700/70">Total anggaran belanja</p>
            </div>
            <div className="group rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-4 transition hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-center justify-between"><span className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">Surplus / Defisit</span><span className="rounded-xl bg-rose-100 p-2 text-rose-700"><FileText className="h-4 w-4" /></span></div>
              <div className="mt-3 truncate text-base font-black tabular-nums text-rose-950">{formatRupiah(apbdSummary.surplus)}</div>
              <p className="mt-1 text-[10px] text-rose-700/70">Selisih pendapatan dan belanja</p>
            </div>
            <div className="group rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4 transition hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-center justify-between"><span className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700">Pembiayaan Netto</span><span className="rounded-xl bg-violet-100 p-2 text-violet-700"><Layers className="h-4 w-4" /></span></div>
              <div className="mt-3 truncate text-base font-black tabular-nums text-violet-950">{formatRupiah(apbdSummary.pembiayaanNetto)}</div>
              <p className="mt-1 text-[10px] text-violet-700/70">Penerimaan dikurangi pengeluaran</p>
            </div>
          </div>
        </div>
      </section>

      {/* KATALOG DOKUMEN LAMPIRAN PERDA APBD */}
      <section className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-black text-slate-900">
              <span className="rounded-lg bg-red-50 p-2 text-[#991B1B]"><Layers className="h-4 w-4" /></span>
              Pilih Dokumen Lampiran
            </div>
            <p className="mt-1 pl-10 text-xs text-slate-500">Pilih salah satu format dokumen untuk melihat rincian dan mencetak lampiran APBD.</p>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-red-100 bg-red-50 px-3 py-1.5 text-[11px] font-bold text-[#7F1D1D]">
            <CheckCircle2 className="h-3.5 w-3.5" /> {activeDocMeta.kodeRomawi}: {activeDocMeta.judul}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {DOKUMEN_CATALOG.map((doc) => {
            const isSelected = activeDocId === doc.id;
            const DocIcon = doc.icon;
            return (
              <button key={doc.id} type="button" onClick={() => { setActiveDocId(doc.id); setSearchTable(""); setTablePage(1); }}
                aria-pressed={isSelected}
                className={`group relative flex min-h-[150px] flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${isSelected ? "border-[#991B1B] bg-white shadow-lg shadow-red-950/10 ring-2 ring-[#991B1B]/10" : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"}`}>
                {isSelected && <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#5E0E14] to-amber-400" />}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <span className={`rounded-lg px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${isSelected ? "bg-[#5E0E14] text-white" : "bg-slate-100 text-slate-600"}`}>{doc.kodeRomawi}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">A4 {doc.orientasi}</span>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className={`shrink-0 rounded-xl bg-gradient-to-br ${doc.color} p-2.5 text-white shadow-sm`}><DocIcon className="h-5 w-5" /></span>
                    <span className="pt-0.5 text-xs font-extrabold leading-relaxed text-slate-800">{doc.judul}</span>
                  </div>
                </div>
                <div className={`mt-4 flex items-center justify-between border-t pt-3 text-[10px] font-bold ${isSelected ? "border-red-100 text-[#7F1D1D]" : "border-slate-100 text-slate-400 group-hover:text-slate-700"}`}>
                  <span>TA {tahun}</span><span className="inline-flex items-center gap-1">{isSelected ? "Dokumen aktif" : "Lihat dokumen"}<ChevronRight className="h-3.5 w-3.5" /></span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          AREA TAMPILAN AKTIF TABEL DOKUMEN SESUAI PERDA 2025
          ================================================================= */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* Header Preview & Action Button */}
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-red-50/40 p-4 sm:p-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h3 className="flex items-center gap-2 text-sm font-black text-slate-900">
                <span>{activeDocMeta.kodeRomawi} : {activeDocMeta.judul}</span>
              </h3>
            </div>
            <p className="mt-1 max-w-3xl text-[10px] leading-relaxed text-slate-500">
              {activeDocMeta.subJudulPerda}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Input Pencarian */}
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTable}
                onChange={(e) => { setSearchTable(e.target.value); setTablePage(1); }}
                placeholder="Cari kode atau uraian..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#991B1B] focus:ring-2 focus:ring-[#991B1B]/10"
              />
            </div>

            {/* Tombol Cetak / PDF Fullscreen Modal */}
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] hover:from-[#46090E] hover:to-[#7F1D1D] text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / Pratinjau PDF</span>
            </button>
          </div>
        </div>

        {/* Tabel Data Dokumen Sesuai Format Perda APBD */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Memuat data dokumen anggaran...
            </div>
          ) : activeDocId === "1_RINGKASAN_APBD" ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                {tahap === "PERUBAHAN" ? (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={2} className="py-2 px-3 font-bold w-28">NOMOR URUT</th>
                      <th rowSpan={2} className="py-2 px-3 font-bold">URAIAN</th>
                      <th colSpan={2} className="py-1.5 px-3 font-bold text-center border-b border-white/20">
                        JUMLAH
                      </th>
                      <th colSpan={2} className="py-1.5 px-3 font-bold text-center border-b border-white/20">
                        Bertambah /(Berkurang)
                      </th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[11px]">
                      <th className="py-1 px-3 text-right w-40">Sebelum Perubahan</th>
                      <th className="py-1 px-3 text-right w-40">Setelah Perubahan</th>
                      <th className="py-1 px-3 text-right w-40">Rp</th>
                      <th className="py-1 px-3 text-right w-20">%</th>
                    </tr>
                    <tr className="bg-slate-100 text-slate-600 font-mono text-[10px]">
                      <th className="py-1 px-3">1</th>
                      <th className="py-1 px-3">2</th>
                      <th className="py-1 px-3 text-right">3</th>
                      <th className="py-1 px-3 text-right">4</th>
                      <th className="py-1 px-3 text-right">5</th>
                      <th className="py-1 px-3 text-right">6</th>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th className="py-2.5 px-3 font-bold w-36">NOMOR URUT</th>
                      <th className="py-2.5 px-3 font-bold">URAIAN</th>
                      <th className="py-2.5 px-3 font-bold text-right w-56">JUMLAH (Rp)</th>
                    </tr>
                    <tr className="bg-slate-100 text-slate-600 font-mono text-[10px]">
                      <th className="py-1 px-3">1</th>
                      <th className="py-1 px-3">2</th>
                      <th className="py-1 px-3 text-right">3</th>
                    </tr>
                  </>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedRows.map((r: any) => {
                  if (r.level === "spacer") {
                    return (
                      <tr key={r.key} className="bg-slate-50/40">
                        <td colSpan={tahap === "PERUBAHAN" ? 6 : 3} className="py-1.5">&nbsp;</td>
                      </tr>
                    );
                  }
                  const hasVal = r.jumlah !== null && r.jumlahPerubahan !== null;
                  const sebelum = r.jumlah || 0;
                  const setelah = r.jumlahPerubahan || 0;
                  const selisih = setelah - sebelum;
                  const persen =
                    sebelum !== 0
                      ? (selisih / Math.abs(sebelum)) * 100
                      : setelah !== 0
                        ? 100
                        : 0;
                  return (
                    <tr
                      key={r.key}
                      className={`hover:bg-amber-50/40 transition-colors ${r.level === 1 || r.level === "total"
                        ? "bg-slate-100 font-extrabold text-slate-900"
                        : r.level === 2
                          ? "font-bold text-slate-800"
                          : "text-slate-700"
                        }`}
                    >
                      <td className="py-2 px-3 font-mono">{r.kode}</td>
                      <td className="py-2 px-3">{r.uraian}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-700">
                        {r.jumlah === null ? "" : formatAngkaPerda(sebelum)}
                      </td>
                      {tahap === "PERUBAHAN" && (
                        <>
                          <td className="py-2 px-3 text-right font-mono font-bold text-[#5E0E14]">
                            {!hasVal ? "" : formatAngkaPerda(setelah)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                            {!hasVal ? "" : formatAngkaPerda(selisih)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-700">
                            {!hasVal ? "" : formatAngkaPerda(persen)}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : activeDocId === "2_RINGKASAN_URUSAN_ORGANISASI" ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                {tahap === "PERUBAHAN" ? (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={3} className="py-2 px-3 font-bold w-28">KODE</th>
                      <th rowSpan={3} className="py-2 px-3 font-bold">URAIAN</th>
                      <th colSpan={2} className="py-1.5 px-2 font-bold text-center border-b border-white/20">
                        PENDAPATAN
                      </th>
                      <th colSpan={6} className="py-1.5 px-2 font-bold text-center border-b border-white/20">
                        BELANJA (Rp)
                      </th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[10px]">
                      <th rowSpan={2} className="py-1 px-2 text-center border-r border-white/10">Penyusunan</th>
                      <th rowSpan={2} className="py-1 px-2 text-center border-r border-white/20">Perubahan</th>
                      <th colSpan={3} className="py-1 px-2 text-center border-b border-white/20 border-r border-white/20">Penyusunan</th>
                      <th colSpan={3} className="py-1 px-2 text-center border-b border-white/20">Perubahan</th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[10px]">
                      <th className="py-1 px-2 text-right">BELANJA TIDAK LANGSUNG</th>
                      <th className="py-1 px-2 text-right">BELANJA LANGSUNG</th>
                      <th className="py-1 px-2 text-right border-r border-white/20">JUMLAH</th>
                      <th className="py-1 px-2 text-right">BELANJA TIDAK LANGSUNG</th>
                      <th className="py-1 px-2 text-right">BELANJA LANGSUNG</th>
                      <th className="py-1 px-2 text-right">JUMLAH</th>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={2} className="py-2 px-3 font-bold w-36">KODE</th>
                      <th rowSpan={2} className="py-2 px-3 font-bold">URAIAN</th>
                      <th rowSpan={2} className="py-2 px-3 font-bold text-right">PENDAPATAN (Rp)</th>
                      <th colSpan={3} className="py-1.5 px-3 font-bold text-center border-b border-white/20">
                        BELANJA (Rp)
                      </th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[11px]">
                      <th className="py-1 px-2 text-right">BELANJA TIDAK LANGSUNG</th>
                      <th className="py-1 px-2 text-right">BELANJA LANGSUNG</th>
                      <th className="py-1 px-2 text-right">JUMLAH</th>
                    </tr>
                  </>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedRows.map((r: any) => (
                  <tr
                    key={r.key}
                    className={`hover:bg-slate-50 ${r.level <= 2 ? "bg-slate-50 font-extrabold text-slate-900" : "text-slate-700"
                      }`}
                  >
                    <td className="py-2 px-3 font-mono text-[#5E0E14]">{r.kode}</td>
                    <td className="py-2 px-3">{r.uraian}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.pendapatan)}</td>
                    {tahap === "PERUBAHAN" && (
                      <td className="py-2 px-2 text-right font-mono font-bold text-[#5E0E14]">
                        {formatAngkaPerda(r.pendapatanPerubahan)}
                      </td>
                    )}
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.belanjaTidakLangsung)}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.belanjaLangsung)}</td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-emerald-800">
                      {formatAngkaPerda(r.jumlahBelanja)}
                    </td>
                    {tahap === "PERUBAHAN" && (
                      <>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.belanjaTidakLangsungPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.belanjaLangsungPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-bold text-[#5E0E14]">
                          {formatAngkaPerda(r.jumlahBelanjaPerubahan)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : activeDocId === "4_REKAP_PROGRAM_KEGIATAN" ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                {tahap === "PERUBAHAN" ? (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={3} className="py-2 px-3 font-bold w-40">KODE</th>
                      <th rowSpan={3} className="py-2 px-3 font-bold">
                        URAIAN, URUSAN, ORGANISASI PROGRAM DAN KEGIATAN
                      </th>
                      <th colSpan={8} className="py-1.5 px-3 font-bold text-center border-b border-white/20">
                        BELANJA LANGSUNG (Rp)
                      </th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[10px]">
                      <th colSpan={4} className="py-1 px-2 text-center border-b border-white/20 border-r border-white/20">Penyusunan</th>
                      <th colSpan={4} className="py-1 px-2 text-center border-b border-white/20">Perubahan</th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[10px]">
                      <th className="py-1 px-2 text-right">BELANJA PEGAWAI</th>
                      <th className="py-1 px-2 text-right">BELANJA BARANG DAN JASA</th>
                      <th className="py-1 px-2 text-right">BELANJA MODAL</th>
                      <th className="py-1 px-2 text-right border-r border-white/20">JUMLAH</th>
                      <th className="py-1 px-2 text-right">BELANJA PEGAWAI</th>
                      <th className="py-1 px-2 text-right">BELANJA BARANG DAN JASA</th>
                      <th className="py-1 px-2 text-right">BELANJA MODAL</th>
                      <th className="py-1 px-2 text-right">JUMLAH</th>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={2} className="py-2 px-3 font-bold w-48">KODE</th>
                      <th rowSpan={2} className="py-2 px-3 font-bold">
                        URAIAN, URUSAN, ORGANISASI PROGRAM DAN KEGIATAN
                      </th>
                      <th colSpan={4} className="py-1.5 px-3 font-bold text-center border-b border-white/20">
                        BELANJA LANGSUNG (Rp)
                      </th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[11px]">
                      <th className="py-1 px-2 text-right">BELANJA PEGAWAI</th>
                      <th className="py-1 px-2 text-right">BELANJA BARANG DAN JASA</th>
                      <th className="py-1 px-2 text-right">BELANJA MODAL</th>
                      <th className="py-1 px-2 text-right">JUMLAH</th>
                    </tr>
                  </>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedRows.map((r: any) => (
                  <tr
                    key={r.key}
                    className={`hover:bg-slate-50 ${r.level <= 4 ? "bg-slate-50 font-extrabold text-slate-900" : "text-slate-700"
                      }`}
                  >
                    <td className="py-2 px-3 font-mono text-[#5E0E14]">{r.kode}</td>
                    <td className="py-2 px-3">{r.uraian}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.pegawai)}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.barangJasa)}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.modal)}</td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-emerald-800">
                      {formatAngkaPerda(r.jumlah)}
                    </td>
                    {tahap === "PERUBAHAN" && (
                      <>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.pegawaiPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.barangJasaPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.modalPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-bold text-[#5E0E14]">
                          {formatAngkaPerda(r.jumlahPerubahan)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : activeDocId === "5_KESELARASAN_FUNGSI" ? (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                {tahap === "PERUBAHAN" ? (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={3} colSpan={4} className="py-2 px-2 font-bold text-center w-24">
                        KODE
                      </th>
                      <th rowSpan={3} className="py-2 px-3 font-bold">URAIAN</th>
                      <th colSpan={10} className="py-1.5 px-2 font-bold text-center border-b border-white/20">
                        KELOMPOK BELANJA
                      </th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[10px]">
                      <th colSpan={5} className="py-1 px-2 text-center border-b border-white/20 border-r border-white/20">Penyusunan</th>
                      <th colSpan={5} className="py-1 px-2 text-center border-b border-white/20">Perubahan</th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[10px]">
                      <th className="py-1 px-2 text-right">OPERASI</th>
                      <th className="py-1 px-2 text-right">MODAL</th>
                      <th className="py-1 px-2 text-right">TIDAK TERDUGA</th>
                      <th className="py-1 px-2 text-right">TRANSFER</th>
                      <th className="py-1 px-2 text-right border-r border-white/20">JUMLAH</th>
                      <th className="py-1 px-2 text-right">OPERASI</th>
                      <th className="py-1 px-2 text-right">MODAL</th>
                      <th className="py-1 px-2 text-right">TIDAK TERDUGA</th>
                      <th className="py-1 px-2 text-right">TRANSFER</th>
                      <th className="py-1 px-2 text-right">JUMLAH</th>
                    </tr>
                    <tr className="bg-slate-100 text-slate-600 font-mono text-[10px]">
                      <th colSpan={4} className="py-1 px-2 text-center">1</th>
                      <th className="py-1 px-3">2</th>
                      <th className="py-1 px-2 text-right">3</th>
                      <th className="py-1 px-2 text-right">4</th>
                      <th className="py-1 px-2 text-right">5</th>
                      <th className="py-1 px-2 text-right">6</th>
                      <th className="py-1 px-2 text-right">7=(3+4+5+6)</th>
                      <th className="py-1 px-2 text-right">8</th>
                      <th className="py-1 px-2 text-right">9</th>
                      <th className="py-1 px-2 text-right">10</th>
                      <th className="py-1 px-2 text-right">11</th>
                      <th className="py-1 px-2 text-right">12=(8+9+10+11)</th>
                    </tr>
                  </>
                ) : (
                  <>
                    <tr className="bg-[#5E0E14] text-white">
                      <th rowSpan={2} colSpan={4} className="py-2 px-2 font-bold text-center w-28">
                        KODE
                      </th>
                      <th rowSpan={2} className="py-2 px-3 font-bold">URAIAN</th>
                      <th colSpan={4} className="py-1.5 px-3 font-bold text-center border-b border-white/20">
                        KELOMPOK BELANJA
                      </th>
                      <th rowSpan={2} className="py-2 px-3 font-bold text-right">JUMLAH</th>
                    </tr>
                    <tr className="bg-[#5E0E14] text-white text-[11px]">
                      <th className="py-1 px-2 text-right">OPERASI</th>
                      <th className="py-1 px-2 text-right">MODAL</th>
                      <th className="py-1 px-2 text-right">TIDAK TERDUGA</th>
                      <th className="py-1 px-2 text-right">TRANSFER</th>
                    </tr>
                  </>
                )}
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedRows.map((r: any) => (
                  <tr
                    key={r.key}
                    className={`hover:bg-slate-50 ${r.isFungsiHeader ? "bg-slate-100 font-extrabold text-slate-900" : "text-slate-700"
                      }`}
                  >
                    <td className="py-2 px-1.5 text-center font-mono">{r.kdFungsi}</td>
                    <td className="py-2 px-1.5 text-center font-mono">{r.kdSubFungsi}</td>
                    <td className="py-2 px-1.5 text-center font-mono">{r.kdUrusan}</td>
                    <td className="py-2 px-1.5 text-center font-mono">{r.kdBidang}</td>
                    <td className="py-2 px-3">{r.uraian}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.operasi)}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.modal)}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.btt)}</td>
                    <td className="py-2 px-2 text-right font-mono">{formatAngkaPerda(r.transfer)}</td>
                    <td className="py-2 px-2 text-right font-mono font-bold text-emerald-800">
                      {formatAngkaPerda(r.jumlah)}
                    </td>
                    {tahap === "PERUBAHAN" && (
                      <>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.operasiPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.modalPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.bttPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                          {formatAngkaPerda(r.transferPerubahan)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono font-bold text-[#5E0E14]">
                          {formatAngkaPerda(r.jumlahPerubahan)}
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : activeDocId === "3_RINCIAN_APBD" ? (
            <div>
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-x-8 gap-y-1">
                  <div>
                    <span className="text-slate-500 font-semibold">Urusan Pemerintahan: </span>
                    <span className="font-bold text-slate-900">{lampiran3Data.urusanLabel}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold">Organisasi: </span>
                    <span className="font-bold text-slate-900">{lampiran3Data.organisasiLabel}</span>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold shadow-2xs">
                  <Building2 className="w-4 h-4 text-[#5E0E14]" />
                  <span className="text-slate-500">OPD:</span>
                  <select
                    value={selectedOpdId}
                    onChange={(e) => {
                      setSelectedOpdId(e.target.value);
                      setTablePage(1);
                    }}
                    className="bg-transparent border-0 focus:ring-0 font-bold text-slate-800 cursor-pointer max-w-[280px] truncate"
                  >
                    {opds.map((o) => (
                      <option key={o.id} value={o.id}>
                        [{o.kd_skpd}] {o.nm_skpd}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#5E0E14] text-white">
                    <th colSpan={12} className="py-2 px-2 font-bold text-center border-r border-white/20">
                      Kode Rekening
                    </th>
                    <th className="py-2 px-3 font-bold">Uraian</th>
                    {tahap === "PERUBAHAN" ? (
                      <>
                        <th className="py-2 px-2 font-bold text-right w-36">Sebelum Perubahan</th>
                        <th className="py-2 px-2 font-bold text-right w-36">Setelah Perubahan</th>
                        <th className="py-2 px-2 font-bold text-right w-36">Bertambah/(Berkurang)</th>
                      </>
                    ) : (
                      <th className="py-2 px-2 font-bold text-right w-40">Jumlah (Rp)</th>
                    )}
                    <th className="py-2 px-2 font-bold w-36">Penjelasan</th>
                    <th className="py-2 px-2 font-bold w-36">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {paginatedRows.map((r: any) =>
                    r.isSpacer ? (
                      <tr key={r.key} className="bg-slate-50/40">
                        <td colSpan={tahap === "PERUBAHAN" ? 18 : 16} className="py-1.5">&nbsp;</td>
                      </tr>
                    ) : (
                      <tr
                        key={r.key}
                        className={`hover:bg-slate-50 ${r.isBold ? "bg-slate-50 font-extrabold text-slate-900" : "text-slate-700"
                          }`}
                      >
                        {r.isSummary ? (
                          <td colSpan={12} className="py-2 px-2" />
                        ) : (
                          r.codes.map((c: string, i: number) => (
                            <td
                              key={i}
                              className={`py-2 px-1 text-center font-mono text-[11px] border-r border-slate-100 ${i === 2 ? "whitespace-nowrap" : ""
                                }`}
                            >
                              {c}
                            </td>
                          ))
                        )}
                        <td className={`py-2 px-3 ${r.isSummary ? "text-center" : ""}`}>{r.uraian}</td>
                        <td className="py-2 px-2 text-right font-mono">
                          {r.sebelum === null ? "" : formatAngkaPerda(r.sebelum)}
                        </td>
                        {tahap === "PERUBAHAN" && (
                          <>
                            <td className="py-2 px-2 text-right font-mono text-[#5E0E14]">
                              {r.setelah === null ? "" : formatAngkaPerda(r.setelah)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono">
                              {r.selisih === null ? "" : formatAngkaPerda(r.selisih)}
                            </td>
                          </>
                        )}
                        <td className="py-2 px-2 text-[11px] text-slate-600">{r.penjelasan}</td>
                        <td className="py-2 px-2 text-[11px] text-slate-600">{r.keterangan}</td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            // Default View
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#5E0E14] text-white">
                  <th className="py-2.5 px-3 font-bold w-36">Kode Rekening</th>
                  <th className="py-2.5 px-3 font-bold">Uraian Dokumen</th>
                  <th className="py-2.5 px-3 font-bold">Perangkat Daerah (SKPD)</th>
                  {tahap === "PERUBAHAN" ? (
                    <>
                      <th className="py-2.5 px-3 font-bold text-right w-40">Penyusunan</th>
                      <th className="py-2.5 px-3 font-bold text-right w-40">Perubahan</th>
                    </>
                  ) : (
                    <th className="py-2.5 px-3 font-bold text-right w-44">Jumlah Anggaran</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {paginatedRows.map((r: any, idx: number) => (
                  <tr key={r.id || idx} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-mono font-bold text-[#5E0E14]">
                      {r.kd_sub_kegiatan || r.kd_rek6}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-medium">
                      {r.nm_sub_kegiatan || r.uraian || r.nm_rek6}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">
                      [{r.kd_skpd}] {r.nm_skpd}
                    </td>
                    {tahap === "PERUBAHAN" ? (
                      <>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                          {formatAngkaPerda(getDrkaNilai(r, "PENYUSUNAN"))}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-extrabold text-[#5E0E14]">
                          {formatAngkaPerda(getDrkaNilai(r, "PERUBAHAN"))}
                        </td>
                      </>
                    ) : (
                      <td className="py-2.5 px-3 text-right font-mono font-extrabold text-emerald-800">
                        {formatRupiah(
                          r.total !== undefined
                            ? r.total
                            : getDrkaNilai(r, "PENYUSUNAN")
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Bar */}
        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          total={activeTableData.length}
          limit={tableLimit}
          onPageChange={setTablePage}
          onLimitChange={(l) => {
            setTableLimit(l);
            setTablePage(1);
          }}
        />
      </div>

      {/* =================================================================
          MODAL REPORT PRATINJAU & CETAK DOKUMEN RESMI (FULLSCREEN DIALOG)
          ================================================================= */}
      {showPrintModal && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full overflow-hidden border border-slate-300 h-[94vh] flex flex-col">
            {/* Header Modal */}
            <div className="bg-gradient-to-r from-[#46090E] via-[#5E0E14] to-[#88131A] text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-white/15 text-amber-300">
                  <Printer className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold">
                    {activeDocMeta.kodeRomawi} : {activeDocMeta.judul}
                  </h3>
                  <p className="text-[11px] text-amber-100">
                    Format Resmi Perda APBD TA {tahun} ({tahap === "PERUBAHAN" ? "Perubahan" : "Penyusunan"}) â€¢ Kertas A4 {activeDocMeta.orientasi.toUpperCase()}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenNewTab}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka di Tab Baru</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#46090E] text-xs font-extrabold shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak / Simpan PDF</span>
                </button>
              </div>
            </div>

            {/* Kanvas Kertas A4 Simulasi Print */}
            <div className="flex-1 bg-slate-800/95 overflow-auto p-4 sm:p-6 flex justify-center items-start">
              <div
                className={`bg-white shadow-2xl rounded-xs overflow-hidden border border-slate-400 ${activeDocMeta.orientasi === "portrait"
                  ? "w-full max-w-[820px] min-h-[1080px]"
                  : "w-full max-w-[1120px] min-h-[790px]"
                  }`}
              >
                <iframe
                  ref={printIframeRef}
                  title={activeDocMeta.judul}
                  srcDoc={generatePerda2025ReportHtml()}
                  className={`w-full border-0 ${activeDocMeta.orientasi === "portrait"
                    ? "h-[1080px]"
                    : "h-[790px]"
                    }`}
                />
              </div>
            </div>

            {/* Footer Modal */}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-between items-center text-xs text-slate-500">
              <div>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL FORM PARAMETER CETAK & PEJABAT PENANDATANGAN
          ================================================================= */}
      {showConfigModal && (
        <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-slate-200">
            <div className="bg-[#5E0E14] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-amber-300" />
                  <span>Parameter Cetak &amp; Penandatangan Perda APBD</span>
                </h3>
                <p className="text-[11px] text-amber-100 mt-0.5">
                  Sesuaikan nomor Perda dan pejabat penandatangan dokumen Perda APBD.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigModal(false)}
                className="text-white/80 hover:text-white text-sm font-bold cursor-pointer"
              >
                âœ•
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Nama Daerah
                  </label>
                  <input
                    type="text"
                    value={pejabatInfo.namaDaerah}
                    onChange={(e) =>
                      setPejabatInfo((p) => ({ ...p, namaDaerah: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Ibu Kota / Tempat Penetapan
                  </label>
                  <input
                    type="text"
                    value={pejabatInfo.ibuKota}
                    onChange={(e) =>
                      setPejabatInfo((p) => ({ ...p, ibuKota: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Nomor Peraturan Daerah
                  </label>
                  <input
                    type="text"
                    value={pejabatInfo.nomorPerda}
                    onChange={(e) =>
                      setPejabatInfo((p) => ({ ...p, nomorPerda: e.target.value }))
                    }
                    placeholder="2 TAHUN 2024"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Tanggal Peraturan Daerah
                  </label>
                  <input
                    type="text"
                    value={pejabatInfo.tanggalPerda}
                    onChange={(e) =>
                      setPejabatInfo((p) => ({ ...p, tanggalPerda: e.target.value }))
                    }
                    placeholder="31 Desember 2024"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-slate-700 font-bold mb-1">
                    Kepala Daerah (Nama &amp; Jabatan Sesuai Format Perda)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={pejabatInfo.bupatiNama}
                      onChange={(e) =>
                        setPejabatInfo((p) => ({ ...p, bupatiNama: e.target.value }))
                      }
                      placeholder="DOLLY PASARIBU"
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-bold"
                    />
                    <input
                      type="text"
                      value={pejabatInfo.bupatiJabatan}
                      onChange={(e) =>
                        setPejabatInfo((p) => ({ ...p, bupatiJabatan: e.target.value }))
                      }
                      placeholder="BUPATI TAPANULI SELATAN"
                      className="w-56 px-3 py-2 rounded-xl border border-slate-300 font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#5E0E14] text-white font-bold cursor-pointer"
                >
                  Simpan Parameter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
