"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Printer,
  Search,
  FileSpreadsheet,
  RotateCcw,
  X,
  Calendar,
  Lock,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import PaginationBar from "@/components/ui/PaginationBar";

interface OpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  singkatan?: string | null;
}

interface PejabatBudItem {
  id: string;
  nama: string;
  nip?: string | null;
  jabatan?: string | null;
}

interface Sp2bItem {
  id: string;
  no_sp2b: string;
  tgl_sp2b: string;
  no_sp3b: string;
  tgl_sp3b?: string | null;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  bulan?: number | null;
  tahap: string;
  pendapatan: number;
  belanja: number;
  jenis: string;
  verif: string;
}

const BULAN_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatTanggalIndo(dateStr?: string | null) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${String(d.getDate()).padStart(2, "0")}-${String(
    d.getMonth() + 1
  ).padStart(2, "0")}-${d.getFullYear()}`;
}

export default function SpbRegisterView() {
  const [tahunAnggaran, setTahunAnggaran] = useState(2026);
  const [opdList, setOpdList] = useState<OpdItem[]>([]);
  const [items, setItems] = useState<Sp2bItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterOpd, setFilterOpd] = useState("ALL");
  const [filterJenis, setFilterJenis] = useState("ALL");
  const [filterTahap, setFilterTahap] = useState("ALL");
  const [filterBulan, setFilterBulan] = useState("ALL");
  const [filterVerif, setFilterVerif] = useState("ALL");
  const [search, setSearch] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // Print modal & signature
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [budList, setBudList] = useState<PejabatBudItem[]>([]);
  const [selectedBudId, setSelectedBudId] = useState("");
  const [penandatanganNama, setPenandatanganNama] = useState("");
  const [penandatanganNip, setPenandatanganNip] = useState("");
  const [penandatanganJabatan, setPenandatanganJabatan] = useState(
    "Kuasa Bendahara Umum Daerah"
  );
  const [tglCetak, setTglCetak] = useState(
    new Date().toISOString().split("T")[0]
  );

  useEffect(() => {
    initScope();
  }, []);

  async function initScope() {
    try {
      const res = await fetch("/api/penatausahaan/spb?scope=true");
      const json = await res.json();
      if (json.success && json.data) {
        setTahunAnggaran(json.data.session?.tahunAnggaran || 2026);
        setOpdList(json.data.opds || []);
        const buds: PejabatBudItem[] = json.data.pejabatBudList || [];
        setBudList(buds);
        if (buds.length > 0) {
          setSelectedBudId(buds[0].id);
          setPenandatanganNama(buds[0].nama || "");
          setPenandatanganNip(buds[0].nip || "");
          if (buds[0].jabatan) {
            setPenandatanganJabatan(buds[0].jabatan);
          }
        }
      }
    } catch {
      // ignore
    }
    fetchRegister();
  }

  useEffect(() => {
    fetchRegister();
  }, [filterOpd, filterJenis, filterTahap, filterBulan, filterVerif]);

  async function fetchRegister() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        tahun: String(tahunAnggaran),
      });
      if (filterOpd !== "ALL") params.append("kd_skpd", filterOpd);
      if (filterJenis !== "ALL") params.append("jenis", filterJenis);
      if (filterTahap !== "ALL") params.append("tahap", filterTahap);
      if (filterBulan !== "ALL") params.append("bulan", filterBulan);
      if (filterVerif !== "ALL") params.append("verif", filterVerif);

      const res = await fetch(`/api/penatausahaan/spb?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setItems(json.data.items || []);
        setCurrentPage(1);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleResetFilter() {
    setFilterOpd("ALL");
    setFilterJenis("ALL");
    setFilterTahap("ALL");
    setFilterBulan("ALL");
    setFilterVerif("ALL");
    setSearch("");
    setCurrentPage(1);
  }

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (r) =>
        r.no_sp2b.toLowerCase().includes(q) ||
        r.no_sp3b.toLowerCase().includes(q) ||
        r.nm_skpd.toLowerCase().includes(q) ||
        (r.nm_unit || "").toLowerCase().includes(q) ||
        (r.keterangan || "").toLowerCase().includes(q)
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, safePage, pageSize]);

  const totalPendapatan = useMemo(
    () => filteredItems.reduce((s, r) => s + (Number(r.pendapatan) || 0), 0),
    [filteredItems]
  );

  const totalBelanja = useMemo(
    () => filteredItems.reduce((s, r) => s + (Number(r.belanja) || 0), 0),
    [filteredItems]
  );

  const verifiedCount = useMemo(
    () => filteredItems.filter((r) => r.verif === "1").length,
    [filteredItems]
  );

  const selectedOpdLabel = useMemo(() => {
    if (filterOpd === "ALL") return "Seluruh Perangkat Daerah (SKPD)";
    const found = opdList.find((o) => o.kd_skpd === filterOpd);
    return found ? `${found.kd_skpd} - ${found.nm_skpd}` : filterOpd;
  }, [filterOpd, opdList]);

  function handlePrintWindow() {
    const printWin = window.open("", "_blank");
    if (!printWin) return;

    const escapeHtml = (str: string) =>
      (str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const rowsHtml =
      filteredItems.length === 0
        ? `<tr><td colspan="9" style="text-align:center;padding:16px;">Tidak ada data SPB.</td></tr>`
        : filteredItems
            .map(
              (r, idx) => `
          <tr>
            <td style="text-align:center;">${idx + 1}</td>
            <td style="text-align:center;">${escapeHtml(formatTanggalIndo(r.tgl_sp2b))}</td>
            <td style="font-family:monospace;font-weight:bold;">${escapeHtml(r.no_sp2b)}</td>
            <td>
              <div style="font-family:monospace;font-weight:600;">${escapeHtml(r.no_sp3b)}</div>
              <div style="font-size:6.5pt;color:#475569;">Tgl: ${escapeHtml(formatTanggalIndo(r.tgl_sp3b))}</div>
            </td>
            <td>
              <div style="font-weight:600;">${escapeHtml(r.nm_skpd)}</div>
              ${r.nm_unit ? `<div style="font-size:6.5pt;color:#475569;">${escapeHtml(r.nm_unit)}</div>` : ""}
            </td>
            <td style="text-align:center;">
              <strong>${escapeHtml(r.jenis)}</strong><br/>
              <span style="font-size:6.5pt;">Tahap ${escapeHtml(r.tahap)}</span>
            </td>
            <td>${escapeHtml(r.keterangan || "-")}</td>
            <td style="text-align:right;font-weight:600;">${escapeHtml(formatRupiah(r.pendapatan))}</td>
            <td style="text-align:right;font-weight:600;">${escapeHtml(formatRupiah(r.belanja))}</td>
            <td style="text-align:center;">${r.verif === "1" ? "Terverifikasi" : "Belum"}</td>
          </tr>`
            )
            .join("");

    const printHtml = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Buku Register SPB - ${escapeHtml(selectedOpdLabel)}</title>
    <style>
      @page {
        size: A4 landscape;
        margin: 8mm 10mm;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: Arial, Helvetica, sans-serif;
        color: #000;
        font-size: 8pt;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .header {
        text-align: center;
        border-bottom: 2px solid #000;
        padding-bottom: 6px;
        margin-bottom: 10px;
      }
      .header h1 {
        margin: 0;
        font-size: 11pt;
        font-weight: bold;
        text-transform: uppercase;
      }
      .header h2 {
        margin: 2px 0 0;
        font-size: 12pt;
        font-weight: bold;
        text-transform: uppercase;
      }
      .header p {
        margin: 2px 0 0;
        font-size: 8.5pt;
      }
      .meta {
        display: flex;
        justify-content: space-between;
        font-size: 8pt;
        margin-bottom: 8px;
      }
      table.reg-table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        border: 1px solid #000;
        font-size: 7.5pt;
      }
      table.reg-table thead {
        display: table-header-group;
      }
      table.reg-table tr {
        page-break-inside: avoid;
        break-inside: avoid;
      }
      table.reg-table th,
      table.reg-table td {
        border: 1px solid #000;
        padding: 4px 5px;
        vertical-align: top;
        word-wrap: break-word;
      }
      table.reg-table th {
        background: #f1f5f9;
        font-weight: bold;
        text-align: center;
        text-transform: uppercase;
        font-size: 7pt;
      }
      table.reg-table tfoot td {
        background: #f8fafc;
        font-weight: bold;
      }
      .ttd-wrap {
        margin-top: 22px;
        display: flex;
        justify-content: flex-end;
      }
      .ttd-box {
        width: 260px;
        text-align: center;
        font-size: 8.5pt;
      }
      .ttd-space {
        height: 54px;
      }
    </style>
  </head>
  <body>
    <div class="header">
      <h1>PEMERINTAH KABUPATEN TAPANULI SELATAN</h1>
      <h2>BUKU REGISTER SURAT PENGESAHAN BELANJA (SPB)</h2>
      <p>TAHUN ANGGARAN ${tahunAnggaran}</p>
    </div>

    <div class="meta">
      <div><strong>OPD:</strong> ${escapeHtml(selectedOpdLabel)}</div>
      <div>
        <strong>Jenis:</strong> ${escapeHtml(filterJenis === "ALL" ? "Semua (JKN/BOK/BOS)" : filterJenis)}
        &nbsp;|&nbsp;
        <strong>Tahap:</strong> ${escapeHtml(filterTahap === "ALL" ? "Semua" : `Tahap ${filterTahap}`)}
        &nbsp;|&nbsp;
        <strong>Bulan:</strong> ${escapeHtml(filterBulan === "ALL" ? "Semua" : BULAN_NAMES[parseInt(filterBulan, 10) - 1] || filterBulan)}
      </div>
    </div>

    <table class="reg-table">
      <thead>
        <tr>
          <th style="width:3.5%;">No</th>
          <th style="width:7%;">Tgl SPB</th>
          <th style="width:14%;">Nomor SPB</th>
          <th style="width:14%;">Nomor & Tgl SP3B</th>
          <th style="width:16%;">SKPD / Unit Kerja</th>
          <th style="width:7%;">Jenis / Tahap</th>
          <th style="width:15.5%;">Keterangan</th>
          <th style="width:9%;">Pendapatan (Rp)</th>
          <th style="width:9%;">Belanja (Rp)</th>
          <th style="width:5%;">Verif</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
      <tfoot>
        <tr>
          <td colspan="7" style="text-align:right;">JUMLAH TOTAL (${filteredItems.length} Dokumen)</td>
          <td style="text-align:right;">${escapeHtml(formatRupiah(totalPendapatan))}</td>
          <td style="text-align:right;">${escapeHtml(formatRupiah(totalBelanja))}</td>
          <td></td>
        </tr>
      </tfoot>
    </table>

    <div class="ttd-wrap">
      <div class="ttd-box">
        <div>Sipirok, ${escapeHtml(formatTanggalIndo(tglCetak))}</div>
        <div style="font-weight:bold;margin-top:2px;">${escapeHtml(penandatanganJabatan)}</div>
        <div class="ttd-space"></div>
        <div style="font-weight:bold;text-decoration:underline;">${escapeHtml(penandatanganNama || "..........................................")}</div>
        <div>NIP. ${escapeHtml(penandatanganNip || "..........................")}</div>
      </div>
    </div>
  </body>
</html>`;

    printWin.document.open();
    printWin.document.write(printHtml);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => {
      printWin.print();
    }, 300);
  }

  return (
    <div className="space-y-5">
      {/* Header & Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-[#88131A]">
                <FileSpreadsheet className="h-3 w-3" />
                Laporan Register SPB
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Tahun Anggaran {tahunAnggaran}
              </span>
            </div>
            <h1 className="mt-1.5 text-xl font-black text-slate-900 tracking-tight">
              Buku Register Surat Pengesahan Belanja (SPB)
            </h1>
            <p className="text-xs text-slate-500">
              Rekapitulasi penerbitan SPB (trhsp2b) lengkap dengan pratinjau cetak resmi A4 Landscape.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetFilter}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setShowPrintModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5E0E14] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#46090E] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak Register SPB</span>
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] font-medium text-slate-500">
              Jumlah Dokumen SPB
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {filteredItems.length}{" "}
              <span className="text-xs font-semibold text-slate-400">Berkas</span>
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/60">
            <div className="text-[11px] font-medium text-emerald-800">
              Total Pendapatan
            </div>
            <div className="text-lg font-black text-emerald-900 mt-1">
              {formatRupiah(totalPendapatan)}
            </div>
          </div>

          <div className="p-3.5 bg-red-50/40 rounded-xl border border-red-200/60">
            <div className="text-[11px] font-medium text-[#88131A]">
              Total Belanja
            </div>
            <div className="text-lg font-black text-[#88131A] mt-1">
              {formatRupiah(totalBelanja)}
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/40 rounded-xl border border-amber-200/60">
            <div className="text-[11px] font-medium text-amber-800">
              Terverifikasi
            </div>
            <div className="text-sm font-black text-amber-900 mt-1">
              {verifiedCount} / {filteredItems.length} Dokumen
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100">
          <select
            value={filterOpd}
            onChange={(e) => setFilterOpd(e.target.value)}
            className="lg:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none"
          >
            <option value="ALL">Semua OPD</option>
            {opdList.map((o) => (
              <option key={o.id} value={o.kd_skpd}>
                {o.kd_skpd} - {o.singkatan || o.nm_skpd}
              </option>
            ))}
          </select>

          <select
            value={filterJenis}
            onChange={(e) => setFilterJenis(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none"
          >
            <option value="ALL">Semua Jenis</option>
            <option value="JKN">JKN</option>
            <option value="BOK">BOK</option>
            <option value="BOS">BOS</option>
          </select>

          <select
            value={filterTahap}
            onChange={(e) => setFilterTahap(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none"
          >
            <option value="ALL">Semua Tahap</option>
            <option value="1">Tahap 1</option>
            <option value="2">Tahap 2</option>
            <option value="3">Tahap 3</option>
            <option value="4">Tahap 4</option>
          </select>

          <select
            value={filterBulan}
            onChange={(e) => setFilterBulan(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none"
          >
            <option value="ALL">Semua Bulan</option>
            {BULAN_NAMES.map((b, i) => (
              <option key={i + 1} value={String(i + 1)}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={filterVerif}
            onChange={(e) => setFilterVerif(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none"
          >
            <option value="ALL">Semua Verifikasi</option>
            <option value="0">Belum Verif (0)</option>
            <option value="1">Terverifikasi (1)</option>
          </select>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari no SPB, no SP3B, OPD, unit, atau keterangan..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-[#5E0E14] focus:outline-none"
          />
        </div>
      </div>

      {/* Tabel Register SPB */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">
            Memuat data Register SPB...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">No</th>
                  <th className="py-3.5 px-4">Tgl & No. SPB</th>
                  <th className="py-3.5 px-4">Tgl & No. SP3B</th>
                  <th className="py-3.5 px-4">OPD / Unit</th>
                  <th className="py-3.5 px-4 text-center">Jenis / Tahap</th>
                  <th className="py-3.5 px-4">Keterangan</th>
                  <th className="py-3.5 px-4 text-right">Pendapatan (Rp)</th>
                  <th className="py-3.5 px-4 text-right">Belanja (Rp)</th>
                  <th className="py-3.5 px-4 text-center">Verifikasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-xs text-slate-400">
                      Tidak ada data SPB untuk filter yang dipilih.
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((row, idx) => {
                    const noUrut = (safePage - 1) * pageSize + idx + 1;
                    return (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 text-center font-mono text-[11px] text-slate-400">
                          {noUrut}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono font-bold text-slate-900">
                            {row.no_sp2b}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                            <Calendar className="w-3 h-3" />
                            <span>{formatTanggalIndo(row.tgl_sp2b)}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-mono font-semibold text-[#88131A]">
                            {row.no_sp3b}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {formatTanggalIndo(row.tgl_sp3b)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800 line-clamp-1">
                            {row.nm_skpd}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            {row.nm_unit || "-"}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="inline-flex items-center gap-1">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-[#88131A] border border-rose-200">
                              {row.jenis}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                              Tahap {row.tahap}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 max-w-xs text-[11px] text-slate-700">
                          <p className="line-clamp-2">{row.keterangan || "-"}</p>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700">
                          {formatRupiah(row.pendapatan)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-amber-700">
                          {formatRupiah(row.belanja)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          {row.verif === "1" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                              <Lock className="w-3 h-3" />
                              Terverifikasi
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                              Belum Verif
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredItems.length > 0 && (
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-extrabold">
                  <tr>
                    <td colSpan={6} className="py-3 px-4 text-right text-xs text-slate-800">
                      TOTAL ({filteredItems.length} Dokumen):
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-emerald-800">
                      {formatRupiah(totalPendapatan)}
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-amber-800">
                      {formatRupiah(totalBelanja)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {filteredItems.length > 0 && (
          <div className="border-t border-slate-100 px-4 py-3">
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              total={filteredItems.length}
              limit={pageSize}
              onPageChange={setCurrentPage}
              onLimitChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          </div>
        )}
      </div>

      {/* MODAL PRATINJAU CETAK REGISTER SPB (A4 LANDSCAPE) */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[95vh] w-full max-w-6xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pratinjau Cetak Buku Register SPB (A4 Landscape)
                </h3>
                <p className="text-xs text-slate-500">
                  Lengkapi penandatangan bila diperlukan lalu klik &quot;Cetak Sekarang&quot;.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintWindow}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shadow cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrintModal(false)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Pengaturan Penandatangan */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 border-b border-slate-200 bg-slate-50 p-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Pejabat (Role BUD)
                </label>
                <select
                  value={selectedBudId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedBudId(id);
                    const found = budList.find((b) => b.id === id);
                    if (found) {
                      setPenandatanganNama(found.nama || "");
                      setPenandatanganNip(found.nip || "");
                      if (found.jabatan) {
                        setPenandatanganJabatan(found.jabatan);
                      }
                    }
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  {budList.length === 0 ? (
                    <option value="">-- Tidak ada user BUD --</option>
                  ) : (
                    budList.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Tanggal Cetak
                </label>
                <input
                  type="date"
                  value={tglCetak}
                  onChange={(e) => setTglCetak(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Jabatan Penandatangan
                </label>
                <input
                  type="text"
                  value={penandatanganJabatan}
                  onChange={(e) => setPenandatanganJabatan(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Nama Penandatangan
                </label>
                <input
                  type="text"
                  value={penandatanganNama}
                  onChange={(e) => setPenandatanganNama(e.target.value)}
                  placeholder="Nama Pejabat"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  NIP Penandatangan
                </label>
                <input
                  type="text"
                  value={penandatanganNip}
                  onChange={(e) => setPenandatanganNip(e.target.value)}
                  placeholder="NIP"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Preview Kertas */}
            <div className="flex-1 overflow-y-auto bg-slate-100 p-6">
              <div className="mx-auto max-w-[1050px] bg-white p-8 shadow-md border border-slate-200 text-black">
                <div className="text-center border-b-2 border-black pb-2 mb-3">
                  <h1 className="text-sm font-bold uppercase">
                    PEMERINTAH KABUPATEN TAPANULI SELATAN
                  </h1>
                  <h2 className="text-base font-black uppercase tracking-wide">
                    BUKU REGISTER SURAT PENGESAHAN BELANJA (SPB)
                  </h2>
                  <p className="text-xs">TAHUN ANGGARAN {tahunAnggaran}</p>
                </div>

                <div className="flex justify-between text-[11px] mb-3">
                  <div>
                    <strong>OPD:</strong> {selectedOpdLabel}
                  </div>
                  <div>
                    <strong>Jenis:</strong>{" "}
                    {filterJenis === "ALL" ? "Semua (JKN/BOK/BOS)" : filterJenis} •{" "}
                    <strong>Tahap:</strong>{" "}
                    {filterTahap === "ALL" ? "Semua" : `Tahap ${filterTahap}`}
                  </div>
                </div>

                <table className="w-full border-collapse border border-black text-[10px]">
                  <thead>
                    <tr className="bg-slate-100 text-center font-bold uppercase">
                      <th className="border border-black p-1.5 w-8">No</th>
                      <th className="border border-black p-1.5 w-20">Tgl SPB</th>
                      <th className="border border-black p-1.5">Nomor SPB</th>
                      <th className="border border-black p-1.5">Nomor & Tgl SP3B</th>
                      <th className="border border-black p-1.5">SKPD / Unit</th>
                      <th className="border border-black p-1.5 w-16">Jenis/Tahap</th>
                      <th className="border border-black p-1.5">Keterangan</th>
                      <th className="border border-black p-1.5 w-24">Pendapatan</th>
                      <th className="border border-black p-1.5 w-24">Belanja</th>
                      <th className="border border-black p-1.5 w-16">Verif</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((r, i) => (
                      <tr key={r.id}>
                        <td className="border border-black p-1 text-center">{i + 1}</td>
                        <td className="border border-black p-1 text-center">
                          {formatTanggalIndo(r.tgl_sp2b)}
                        </td>
                        <td className="border border-black p-1 font-mono font-bold">
                          {r.no_sp2b}
                        </td>
                        <td className="border border-black p-1">
                          <div className="font-mono">{r.no_sp3b}</div>
                          <div className="text-[9px] text-slate-600">
                            {formatTanggalIndo(r.tgl_sp3b)}
                          </div>
                        </td>
                        <td className="border border-black p-1">
                          <div className="font-semibold">{r.nm_skpd}</div>
                          {r.nm_unit && (
                            <div className="text-[9px] text-slate-600">{r.nm_unit}</div>
                          )}
                        </td>
                        <td className="border border-black p-1 text-center">
                          <strong>{r.jenis}</strong>
                          <div>T.{r.tahap}</div>
                        </td>
                        <td className="border border-black p-1">
                          {r.keterangan || "-"}
                        </td>
                        <td className="border border-black p-1 text-right">
                          {formatRupiah(r.pendapatan)}
                        </td>
                        <td className="border border-black p-1 text-right">
                          {formatRupiah(r.belanja)}
                        </td>
                        <td className="border border-black p-1 text-center">
                          {r.verif === "1" ? "Ya" : "Belum"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold">
                      <td colSpan={7} className="border border-black p-1.5 text-right">
                        JUMLAH TOTAL ({filteredItems.length} Dokumen)
                      </td>
                      <td className="border border-black p-1.5 text-right">
                        {formatRupiah(totalPendapatan)}
                      </td>
                      <td className="border border-black p-1.5 text-right">
                        {formatRupiah(totalBelanja)}
                      </td>
                      <td className="border border-black p-1.5" />
                    </tr>
                  </tfoot>
                </table>

                <div className="mt-8 flex justify-end text-center text-[11px]">
                  <div className="w-64">
                    <div>Sipirok, {formatTanggalIndo(tglCetak)}</div>
                    <div className="font-bold mt-0.5">{penandatanganJabatan}</div>
                    <div className="h-14" />
                    <div className="font-bold underline">
                      {penandatanganNama || ".........................................."}
                    </div>
                    <div>NIP. {penandatanganNip || ".........................."}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
