"use client";

import React, { useState, useEffect, useMemo } from "react";
import * as XLSX from "xlsx";
import PaginationBar from "@/components/ui/PaginationBar";
import {
  Search,
  RefreshCw,
  Printer,
  DollarSign,
  FileCheck2,
  Receipt,
  CreditCard,
  ArrowUpRight,
  RotateCcw,
  FileSpreadsheet,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

interface Sp2dCairItem {
  id: string;
  tahunAnggaran: number;
  no_sp2d: string;
  tgl_sp2d: string;
  tgl_cair: string | null;
  no_spm: string;
  no_spp: string;
  kd_skpd: string;
  nm_skpd: string;
  jenis_sp2d: string;
  keperluan: string;
  nilai: number;
  nilai_potongan: number;
  nilai_bersih: number;
  nama_penerima: string | null;
  bank_penerima: string | null;
  rek_penerima: string | null;
  nama_bank_pembayar: string | null;
  rek_bank_pembayar: string | null;
  no_transaksi_bank: string | null;
  status: string;
  posting?: number;
}

interface PejabatBudItem {
  id: string;
  nama: string;
  nip: string;
}

export default function PengeluaranView() {
  const [dataList, setDataList] = useState<Sp2dCairItem[]>([]);
  const [summary, setSummary] = useState({
    totalBruto: 0,
    totalPotongan: 0,
    totalNetto: 0,
    totalSp2dCair: 0,
  });
  const [loading, setLoading] = useState(true);
  const [tahunAnggaran, setTahunAnggaran] = useState<number>(2026);
  const [pejabatBud, setPejabatBud] = useState<PejabatBudItem | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [filterOpd, setFilterOpd] = useState("ALL");
  const [filterPosting, setFilterPosting] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [opdList, setOpdList] = useState<Array<{ id: string; kd_skpd: string; nm_skpd: string }>>([]);

  // Posting Jurnal Checklist State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [postingLoading, setPostingLoading] = useState(false);
  const [postingNotice, setPostingNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Modal Detail Jurnal
  const [jurnalModalItem, setJurnalModalItem] = useState<Sp2dCairItem | null>(null);
  const [jurnalLoading, setJurnalLoading] = useState(false);
  const [jurnalError, setJurnalError] = useState<string | null>(null);
  const [jurnalData, setJurnalData] = useState<{
    noVoucher: string;
    jurnal: any | null;
  } | null>(null);

  const isNihilType = (jenis?: string) =>
    ["GU_NIHIL", "GU-NIHIL", "TU_NIHIL", "TU-NIHIL"].includes(
      (jenis || "").toUpperCase()
    );

  // Load Referensi OPD & Scope
  useEffect(() => {
    async function loadRef() {
      try {
        const [res, scopeRes] = await Promise.all([
          fetch("/api/penatausahaan/bud/referensi"),
          fetch("/api/penatausahaan/sp2d?scope=true"),
        ]);
        const json = await res.json();
        if (json.success) {
          setOpdList(json.data.opdList || []);
        }
        const scopeJson = await scopeRes.json();
        if (scopeJson.success && scopeJson.data?.session?.tahunAnggaran) {
          setTahunAnggaran(scopeJson.data.session.tahunAnggaran);
        }
        if (scopeJson.success && scopeJson.data?.pejabatBud?.length > 0) {
          setPejabatBud(scopeJson.data.pejabatBud[0]);
        }
      } catch (e) {
        console.error("Gagal memuat referensi:", e);
      }
    }
    loadRef();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (filterOpd !== "ALL") q.set("opdId", filterOpd);
      if (filterPosting !== "ALL") q.set("status_posting", filterPosting);
      if (startDate) q.set("startDate", startDate);
      if (endDate) q.set("endDate", endDate);
      if (search) q.set("q", search);

      const res = await fetch(`/api/penatausahaan/bud/pengeluaran?${q.toString()}`);
      const json = await res.json();
      if (json.success) {
        setDataList(json.data || []);
        setSelectedIds([]);
        setSummary(
          json.summary || {
            totalBruto: 0,
            totalPotongan: 0,
            totalNetto: 0,
            totalSp2dCair: 0,
          }
        );
      }
    } catch (e) {
      console.error("Gagal memuat daftar pengeluaran:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchData();
  }, [filterOpd, filterPosting, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    fetchData();
  };

  const totalPages = Math.ceil(dataList.length / pageSize) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return dataList.slice(start, start + pageSize);
  }, [dataList, currentPage, pageSize]);

  const eligiblePageList = useMemo(
    () => paginatedList.filter((item) => !isNihilType(item.jenis_sp2d)),
    [paginatedList]
  );

  const selectedUnpostedCount = useMemo(() => {
    const set = new Set(selectedIds);
    return dataList.filter(
      (d) => set.has(d.id) && !isNihilType(d.jenis_sp2d) && (Number(d.posting) || 0) !== 1
    ).length;
  }, [dataList, selectedIds]);

  const selectedPostedCount = useMemo(() => {
    const set = new Set(selectedIds);
    return dataList.filter(
      (d) => set.has(d.id) && !isNihilType(d.jenis_sp2d) && Number(d.posting) === 1
    ).length;
  }, [dataList, selectedIds]);

  const allPageSelected =
    eligiblePageList.length > 0 &&
    eligiblePageList.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllPage = (checked: boolean) => {
    if (checked) {
      const pageIds = eligiblePageList.map((item) => item.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageSet = new Set(eligiblePageList.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handlePostingJurnal = async (action: "posting" | "unposting") => {
    if (selectedIds.length === 0) return;
    setPostingLoading(true);
    setPostingNotice(null);
    try {
      const res = await fetch("/api/penatausahaan/bud/pengeluaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          ids: selectedIds,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memproses posting jurnal");
      }
      setPostingNotice({
        type: "success",
        message: json.message || "Berhasil memproses jurnal pengeluaran daerah",
      });
      await fetchData();
    } catch (err: any) {
      setPostingNotice({
        type: "error",
        message: err.message || "Terjadi kesalahan saat memproses jurnal",
      });
    } finally {
      setPostingLoading(false);
    }
  };

  const handleOpenJurnalDetail = async (item: Sp2dCairItem) => {
    setJurnalModalItem(item);
    setJurnalLoading(true);
    setJurnalError(null);
    setJurnalData(null);
    try {
      const res = await fetch(
        `/api/penatausahaan/bud/pengeluaran?action=jurnal-detail&id=${encodeURIComponent(
          item.id
        )}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memuat detail jurnal");
      }
      setJurnalData({
        noVoucher: json.data?.noVoucher || "-",
        jurnal: json.data?.jurnal || null,
      });
    } catch (err: any) {
      setJurnalError(err.message || "Terjadi kesalahan saat memuat detail jurnal");
    } finally {
      setJurnalLoading(false);
    }
  };

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val || 0);

  const formatAngka = (val: number) =>
    new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val || 0);

  const handleExportExcel = () => {
    const rowsData: (string | number)[][] = [
      ["PENGELUARAN DAERAH (DAFTAR SP2D CAIR)"],
      [`TAHUN ANGGARAN ${tahunAnggaran}`],
      [],
      [
        "NO",
        "NO. SP2D",
        "NO. SPM",
        "TGL CAIR",
        "NO. REF BANK",
        "SKPD",
        "PENERIMA",
        "JENIS SP2D",
        "KEPERLUAN",
        "BRUTO (Rp)",
        "POTONGAN (Rp)",
        "NETTO (Rp)",
      ],
      ...dataList.map((item, idx) => [
        idx + 1,
        item.no_sp2d,
        item.no_spm,
        item.tgl_cair
          ? new Date(item.tgl_cair).toLocaleDateString("id-ID")
          : new Date(item.tgl_sp2d).toLocaleDateString("id-ID"),
        item.no_transaksi_bank || "-",
        item.nm_skpd,
        item.nama_penerima || "-",
        item.jenis_sp2d.replace(/_/g, " "),
        item.keperluan,
        item.nilai,
        item.nilai_potongan,
        item.nilai_bersih,
      ]),
      [
        "TOTAL",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        summary.totalBruto,
        summary.totalPotongan,
        summary.totalNetto,
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rowsData);
    ws["!cols"] = [
      { wch: 6 },
      { wch: 28 },
      { wch: 26 },
      { wch: 13 },
      { wch: 20 },
      { wch: 28 },
      { wch: 22 },
      { wch: 16 },
      { wch: 36 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "SP2D Cair");
    XLSX.writeFile(wb, `Pengeluaran_SP2D_Cair_TA_${tahunAnggaran}.xlsx`);
  };

  const handlePrintAction = () => {
    const printWin = window.open("", "_blank");
    if (!printWin) return;
    const escapeHtml = (str: string) =>
      (str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const tglCetak = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const html = `<!DOCTYPE html>
      <html><head><meta charset="utf-8" /><title>Daftar Pengeluaran SP2D Cair</title>
      <style>
        @page { size: A4 landscape; margin: 10mm 8mm; }
        * { box-sizing: border-box; }
        body { font-family: "Times New Roman", Times, serif; font-size: 7.5pt; color: #000; margin: 0; }
        .header { text-align: center; margin-bottom: 10px; }
        .gov { font-size: 9.5pt; font-weight: bold; }
        .title { font-size: 11pt; font-weight: bold; margin-top: 2px; }
        .periode { font-size: 8pt; font-style: italic; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 7pt; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th, td { border: 1px solid #000; padding: 3px 4px; vertical-align: top; word-wrap: break-word; overflow-wrap: anywhere; }
        th { background: #f1f5f9; text-align: center; }
        .num { text-align: right; font-family: "Courier New", monospace; white-space: nowrap; }
        .row-total td { font-weight: bold; background: #f8fafc; border-top: 1.5px solid #000; }
        .ttd-area { margin-top: 16px; display: flex; justify-content: flex-end; page-break-inside: avoid; }
        .ttd-box { width: 260px; text-align: center; font-size: 8pt; line-height: 1.35; }
        .ttd-space { height: 46px; }
      </style></head><body>
      <div class="header">
        <div class="gov">PEMERINTAH KABUPATEN TAPANULI SELATAN</div>
        <div class="title">DAFTAR PENGELUARAN DAERAH (SP2D CAIR)</div>
        <div class="periode">TAHUN ANGGARAN ${tahunAnggaran}</div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:3%">No</th>
            <th style="width:15%">No. SP2D / SPM</th>
            <th style="width:9%">Tgl Cair / Ref</th>
            <th style="width:16%">SKPD / Penerima</th>
            <th style="width:24%">Jenis / Keperluan</th>
            <th style="width:11%">Bruto (Rp)</th>
            <th style="width:11%">Potongan (Rp)</th>
            <th style="width:11%">Netto (Rp)</th>
          </tr>
        </thead>
        <tbody>
          ${dataList.length === 0
        ? `<tr><td colspan="8" style="text-align:center;padding:12px;">Belum ada data SP2D cair.</td></tr>`
        : dataList
          .map(
            (item, idx) => `<tr>
                <td style="text-align:center">${idx + 1}</td>
                <td><div style="font-family:monospace;font-weight:bold">${escapeHtml(item.no_sp2d)}</div><div style="font-size:6.5pt">SPM: ${escapeHtml(item.no_spm)}</div></td>
                <td><div>${item.tgl_cair ? new Date(item.tgl_cair).toLocaleDateString("id-ID") : new Date(item.tgl_sp2d).toLocaleDateString("id-ID")}</div><div style="font-size:6.5pt">${escapeHtml(item.no_transaksi_bank || "-")}</div></td>
                <td><div><strong>${escapeHtml(item.nm_skpd)}</strong></div><div style="font-size:6.5pt">${escapeHtml(item.nama_penerima || "-")}</div></td>
                <td><div><strong>[${escapeHtml(item.jenis_sp2d.replace(/_/g, " "))}]</strong> ${escapeHtml(item.keperluan)}</div></td>
                <td class="num">${formatAngka(item.nilai)}</td>
                <td class="num">${formatAngka(item.nilai_potongan)}</td>
                <td class="num">${formatAngka(item.nilai_bersih)}</td>
              </tr>`
          )
          .join("")
      }
          <tr class="row-total">
            <td colspan="5" style="text-align:right">TOTAL PENGELUARAN SP2D CAIR</td>
            <td class="num">${formatAngka(summary.totalBruto)}</td>
            <td class="num">${formatAngka(summary.totalPotongan)}</td>
            <td class="num">${formatAngka(summary.totalNetto)}</td>
          </tr>
        </tbody>
      </table>
      <div class="ttd-area"><div class="ttd-box">
        <div>Sipirok, ${escapeHtml(tglCetak)}</div>
        <div style="font-weight:bold;margin-top:2px;">KUASA BENDAHARA UMUM DAERAH</div>
        <div class="ttd-space"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escapeHtml(pejabatBud?.nama || "....................................")}</div>
        <div>${pejabatBud?.nip ? `NIP. ${escapeHtml(pejabatBud.nip)}` : "NIP. .............................."}</div>
      </div></div>
      <script>window.onload=function(){setTimeout(function(){window.print();},300);};</script>
      </body></html>`;
    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
  };

  return (
    <div className="space-y-5">
      {/* Header Utama Modern */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#5E0E14] to-[#88131A] text-white flex items-center justify-center shadow-sm shrink-0">
              <ArrowUpRight className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  Pengeluaran Daerah (Daftar SP2D Cair)
                </h1>
                <span className="inline-flex items-center rounded-full bg-[#5E0E14]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#5E0E14]">
                  TA {tahunAnggaran}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Daftar Surat Perintah Pencairan Dana (SP2D) yang telah dicairkan melalui Bank Penyalur RKUD
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              onClick={handlePrintAction}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5E0E14] hover:bg-[#46090E] text-xs font-bold text-white shadow-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak</span>
            </button>
            <button
              type="button"
              onClick={fetchData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Segarkan</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Summary Cards Modern */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="relative overflow-hidden bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-teal-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total SP2D Cair
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2.5 tabular-nums">
            {summary.totalSp2dCair} <span className="text-sm font-bold text-slate-500">Dokumen</span>
          </div>
          <span className="text-[11px] text-teal-700 font-semibold mt-1.5 inline-block">
            Telah ditransfer ke rekening penerima
          </span>
        </div>

        <div className="relative overflow-hidden bg-white rounded-2xl border border-blue-200/80 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-blue-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
              Nilai Belanja (Bruto)
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-black text-blue-800 mt-2.5 font-mono tabular-nums tracking-tight">
            {formatRupiah(summary.totalBruto)}
          </div>
          <span className="text-[11px] text-slate-500 mt-1.5 inline-block">
            Beban APBD Tahun {tahunAnggaran}
          </span>
        </div>

        <div className="relative overflow-hidden bg-white rounded-2xl border border-amber-200/80 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Potongan Pajak / Lainnya
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-black text-amber-700 mt-2.5 font-mono tabular-nums tracking-tight">
            - {formatRupiah(summary.totalPotongan)}
          </div>
          <span className="text-[11px] text-amber-800 font-medium mt-1.5 inline-block">
            Pemotongan e-Billing Pajak &amp; IWP
          </span>
        </div>

        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50/60 to-white rounded-2xl border border-emerald-200/90 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-emerald-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Nilai Bersih Cair (Netto)
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-lg sm:text-xl font-black text-emerald-800 mt-2.5 font-mono tabular-nums tracking-tight">
            {formatRupiah(summary.totalNetto)}
          </div>
          <span className="text-[11px] text-emerald-700 font-semibold mt-1.5 inline-block">
            Total Kas Keluar dari RKUD
          </span>
        </div>
      </div>

      {/* Filter Bar Modern */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Pencarian Cepat
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="No. SP2D / SPM / Penerima / Ref Bank..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#5E0E14]"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Perangkat Daerah (SKPD)
            </label>
            <select
              value={filterOpd}
              onChange={(e) => setFilterOpd(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#5E0E14]"
            >
              <option value="ALL">-- Seluruh SKPD / OPD --</option>
              {opdList.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.kd_skpd} - {o.nm_skpd}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Status Posting
            </label>
            <select
              value={filterPosting}
              onChange={(e) => setFilterPosting(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:border-[#5E0E14]"
            >
              <option value="ALL">-- Semua Status --</option>
              <option value="BELUM">Belum Posting</option>
              <option value="SUDAH">Sudah Posting</option>
            </select>
          </div>

          <div className="md:col-span-3 grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Dari Tgl Cair
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Sampai Tgl Cair
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-1">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilterOpd("ALL");
                setFilterPosting("ALL");
                setStartDate("");
                setEndDate("");
              }}
              className="w-full inline-flex items-center justify-center px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Reset Filter"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      </div>

      {/* Tabel Pengeluaran SP2D Cair */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Daftar Dokumen SP2D yang Telah Dicairkan (Kas Keluar)
            </h3>
            <p className="text-[11px] text-slate-500">
              Menampilkan {dataList.length} dokumen SP2D cair oleh Kuasa BUD
              {selectedIds.length > 0 && ` • ${selectedIds.length} dipilih`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePostingJurnal("posting")}
              disabled={postingLoading || selectedUnpostedCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white shadow-xs transition cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Posting Jurnal
                {selectedUnpostedCount > 0 ? ` (${selectedUnpostedCount})` : ""}
              </span>
            </button>
            {selectedPostedCount > 0 && (
              <button
                type="button"
                onClick={() => handlePostingJurnal("unposting")}
                disabled={postingLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 text-xs font-semibold text-amber-800 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Batal Posting ({selectedPostedCount})</span>
              </button>
            )}
          </div>
        </div>

        {postingNotice && (
          <div
            className={`mx-5 mt-3 px-4 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 ${
              postingNotice.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-800"
            }`}
          >
            <div className="flex items-center gap-2">
              {postingNotice.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              )}
              <span>{postingNotice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setPostingNotice(null)}
              className="p-0.5 hover:opacity-70 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600 border-collapse">
            <thead className="bg-slate-100/90 text-[10px] font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={(e) => toggleSelectAllPage(e.target.checked)}
                    className="w-3.5 h-3.5 accent-indigo-700 cursor-pointer"
                    title="Pilih semua SP2D non-Nihil pada halaman ini"
                  />
                </th>
                <th className="px-3.5 py-3 text-center w-12">No</th>
                <th className="px-3.5 py-3 min-w-[180px]">No. SP2D / No. SPM</th>
                <th className="px-3.5 py-3 min-w-[140px]">Tgl. Cair / Ref Bank</th>
                <th className="px-3.5 py-3 min-w-[190px]">SKPD / Penerima</th>
                <th className="px-3.5 py-3 min-w-[230px]">Jenis / Keperluan</th>
                <th className="px-3.5 py-3 text-right whitespace-nowrap">Nilai Bruto (Rp)</th>
                <th className="px-3.5 py-3 text-right whitespace-nowrap">Potongan (Rp)</th>
                <th className="px-3.5 py-3 text-right whitespace-nowrap">Nilai Cair / Netto (Rp)</th>
                <th className="px-3.5 py-3 text-center w-32">Status Posting</th>
                <th className="px-3.5 py-3 text-center w-20">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-xs italic text-slate-400">
                    Memuat daftar SP2D yang cair...
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-10 text-center text-xs italic text-slate-400">
                    Belum ada data SP2D dengan status cair pada filter yang dipilih.
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, idx) => {
                  const isNihil = isNihilType(item.jenis_sp2d);
                  const isChecked = selectedIds.includes(item.id);
                  const isPosted = Number(item.posting) === 1;
                  return (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/80 transition-colors ${
                      isChecked ? "bg-indigo-50/50" : "even:bg-slate-50/30"
                    }`}
                  >
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isNihil}
                        onChange={() => toggleSelectItem(item.id)}
                        title={
                          isNihil
                            ? "SP2D GU-NIHIL / TU-NIHIL dikecualikan dari posting jurnal"
                            : "Pilih untuk posting jurnal"
                        }
                        className="w-3.5 h-3.5 accent-indigo-700 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="px-3.5 py-3 text-center font-medium text-slate-400 tabular-nums">
                      {(currentPage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-mono font-bold text-slate-900">{item.no_sp2d}</div>
                      <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                        SPM: {item.no_spm}
                      </div>
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-semibold text-emerald-800">
                        {item.tgl_cair
                          ? new Date(item.tgl_cair).toLocaleDateString("id-ID")
                          : new Date(item.tgl_sp2d).toLocaleDateString("id-ID")}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                        Ref: {item.no_transaksi_bank || "-"}
                      </div>
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-semibold text-slate-800">{item.nm_skpd}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Ke: {item.nama_penerima || "-"} ({item.bank_penerima || "Bank"})
                      </div>
                    </td>
                    <td className="px-3.5 py-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5E0E14]/10 text-[#5E0E14]">
                        {item.jenis_sp2d.replace(/_/g, " ")}
                      </span>
                      <p className="mt-1 text-[11px] text-slate-600 line-clamp-2 leading-snug" title={item.keperluan}>
                        {item.keperluan}
                      </p>
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-medium text-slate-800 whitespace-nowrap tabular-nums">
                      {formatAngka(item.nilai)}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono text-amber-700 whitespace-nowrap tabular-nums">
                      {item.nilai_potongan > 0 ? `- ${formatAngka(item.nilai_potongan)}` : "0,00"}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap tabular-nums">
                      {formatAngka(item.nilai_bersih)}
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      {isNihil ? (
                        <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 whitespace-nowrap">
                          Dikecualikan (Nihil)
                        </span>
                      ) : isPosted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 whitespace-nowrap">
                          <CheckCircle2 className="w-3 h-3" />
                          Sudah Posting
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 whitespace-nowrap">
                          Belum Posting
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleOpenJurnalDetail(item)}
                        disabled={isNihil}
                        className="p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        title={
                          isNihil
                            ? "SP2D Nihil tidak memiliki jurnal pengeluaran BUD"
                            : "Lihat Detail Jurnal"
                        }
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
            {dataList.length > 0 && (
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td colSpan={6} className="px-4 py-3 text-right uppercase text-[11px] tracking-wider">
                    Total Pengeluaran SP2D Cair
                  </td>
                  <td className="px-3.5 py-3 text-right text-slate-900 font-mono whitespace-nowrap tabular-nums">
                    {formatAngka(summary.totalBruto)}
                  </td>
                  <td className="px-3.5 py-3 text-right text-amber-700 font-mono whitespace-nowrap tabular-nums">
                    - {formatAngka(summary.totalPotongan)}
                  </td>
                  <td className="px-3.5 py-3 text-right text-emerald-700 font-mono text-sm whitespace-nowrap tabular-nums">
                    {formatAngka(summary.totalNetto)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
        {dataList.length > 0 && (
          <div className="border-t border-slate-200 p-3">
            <PaginationBar
              page={currentPage}
              totalPages={totalPages}
              total={dataList.length}
              limit={pageSize}
              onPageChange={(p) => setCurrentPage(p)}
              onLimitChange={(l) => {
                setPageSize(l);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* Modal Detail Jurnal Pengeluaran BUD */}
      {jurnalModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5E0E14] to-[#88131A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5" />
                <div>
                  <h3 className="text-sm font-bold">
                    Detail Jurnal Pengeluaran Daerah (SP2D)
                  </h3>
                  <p className="text-[11px] text-white/80">
                    {jurnalModalItem.no_sp2d} • {jurnalModalItem.nm_skpd}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setJurnalModalItem(null)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[75vh] overflow-y-auto">
              {jurnalLoading ? (
                <div className="py-10 text-center text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Memuat detail jurnal dari trhmaping / trdmaping...
                </div>
              ) : jurnalError ? (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{jurnalError}</span>
                </div>
              ) : !jurnalData?.jurnal ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-2">
                  <span className="inline-flex items-center rounded-full bg-slate-200 px-3 py-1 text-[11px] font-bold text-slate-700">
                    Belum Posting
                  </span>
                  <p className="text-slate-600">
                    SP2D ini belum diposting ke jurnal (
                    <span className="font-mono font-semibold">
                      {jurnalData?.noVoucher || "-"}
                    </span>
                    ). Silakan checklist data ini lalu klik{" "}
                    <strong>Posting Jurnal</strong>.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        No. Voucher
                      </span>
                      <span className="font-mono font-bold text-slate-900">
                        {jurnalData.jurnal.no_voucher}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Tanggal Voucher
                      </span>
                      <span className="font-semibold text-slate-800">
                        {jurnalData.jurnal.tgl_voucher
                          ? new Date(jurnalData.jurnal.tgl_voucher).toLocaleDateString(
                              "id-ID"
                            )
                          : "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Jenis / Tabel
                      </span>
                      <span className="font-mono font-semibold text-indigo-700">
                        {jurnalData.jurnal.jns_transaksi || "-"} / Tabel{" "}
                        {jurnalData.jurnal.tabel || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Status Posting
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" />
                        Sudah Posting ({jurnalData.jurnal.posting ?? 1})
                      </span>
                    </div>
                    <div className="sm:col-span-2 lg:col-span-4 border-t border-slate-200 pt-2">
                      <span className="text-[10px] font-bold uppercase text-slate-500 block">
                        Keterangan / Keperluan
                      </span>
                      <span className="text-slate-800">
                        {jurnalData.jurnal.keterangan || "-"}
                      </span>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="px-3.5 py-2.5 w-36">Kode Rekening</th>
                          <th className="px-3.5 py-2.5">Nama Rekening</th>
                          <th className="px-3.5 py-2.5 text-center w-14">D/K</th>
                          <th className="px-3.5 py-2.5 text-right w-36">Debet (Rp)</th>
                          <th className="px-3.5 py-2.5 text-right w-36">Kredit (Rp)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(jurnalData.jurnal.details || []).map((d: any) => (
                          <tr key={d.id} className="hover:bg-slate-50">
                            <td className="px-3.5 py-2.5 font-mono font-semibold text-slate-900">
                              {d.kd_rek6}
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-800">
                              {d.nm_rek6}
                            </td>
                            <td className="px-3.5 py-2.5 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded font-bold text-[10px] ${
                                  d.rk === "D"
                                    ? "bg-blue-50 text-blue-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {d.rk}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                              {formatAngka(Number(d.debet) || 0)}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-slate-900 tabular-nums">
                              {formatAngka(Number(d.kredit) || 0)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot className="bg-slate-100 font-bold border-t border-slate-300">
                        <tr>
                          <td colSpan={3} className="px-3.5 py-2.5 text-right">
                            Total
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-emerald-700 tabular-nums">
                            {formatAngka(Number(jurnalData.jurnal.total_debet) || 0)}
                          </td>
                          <td className="px-3.5 py-2.5 text-right font-mono text-emerald-700 tabular-nums">
                            {formatAngka(Number(jurnalData.jurnal.total_kredit) || 0)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setJurnalModalItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
