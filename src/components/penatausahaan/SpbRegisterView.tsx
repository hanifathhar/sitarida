"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Printer, Search, FileSpreadsheet } from "lucide-react";
import { formatRupiah } from "@/lib/utils";

interface OpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  singkatan?: string | null;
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
      }
    } finally {
      setLoading(false);
    }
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

  const totalPendapatan = useMemo(
    () => filteredItems.reduce((s, r) => s + (Number(r.pendapatan) || 0), 0),
    [filteredItems]
  );

  const totalBelanja = useMemo(
    () => filteredItems.reduce((s, r) => s + (Number(r.belanja) || 0), 0),
    [filteredItems]
  );

  return (
    <div className="space-y-5">
      {/* Filter & Header (sembunyikan saat print) */}
      <div className="print:hidden bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-[#88131A]">
              <FileSpreadsheet className="h-3 w-3" />
              Laporan Register SPB
            </span>
            <h1 className="mt-1.5 text-xl font-black text-slate-900">
              Buku Register Surat Pengesahan Belanja (SPB)
            </h1>
            <p className="text-xs text-slate-500">
              Tahun Anggaran {tahunAnggaran} • Rekapitulasi seluruh penerbitan SPB (trhsp2b).
            </p>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5E0E14] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#46090E] cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Register SPB</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100">
          <select
            value={filterOpd}
            onChange={(e) => setFilterOpd(e.target.value)}
            className="lg:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">Semua Jenis</option>
            <option value="JKN">JKN</option>
            <option value="BOK">BOK</option>
            <option value="BOS">BOS</option>
          </select>

          <select
            value={filterTahap}
            onChange={(e) => setFilterTahap(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari no SPB, no SP3B, OPD, unit, atau keterangan..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-[#5E0E14] focus:outline-none"
          />
        </div>
      </div>

      {/* Area Laporan / Print */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 print:border-none print:shadow-none print:p-0">
        <div className="hidden print:block text-center mb-4">
          <h2 className="text-base font-bold uppercase">
            BUKU REGISTER SURAT PENGESAHAN BELANJA (SPB)
          </h2>
          <p className="text-xs">TAHUN ANGGARAN {tahunAnggaran}</p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-slate-400">
            Memuat data Register SPB...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-300 bg-slate-50 text-[10px] font-extrabold uppercase text-slate-700">
                  <th className="py-3 px-2 text-center w-10">No</th>
                  <th className="py-3 px-2">Tgl & No. SPB</th>
                  <th className="py-3 px-2">Tgl & No. SP3B</th>
                  <th className="py-3 px-2">OPD / Unit</th>
                  <th className="py-3 px-2 text-center">Jenis / Tahap</th>
                  <th className="py-3 px-2">Keterangan</th>
                  <th className="py-3 px-2 text-right">Pendapatan (Rp)</th>
                  <th className="py-3 px-2 text-right">Belanja (Rp)</th>
                  <th className="py-3 px-2 text-center">Verif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                      Tidak ada data SPB untuk filter yang dipilih.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-mono font-bold text-slate-900">
                          {row.no_sp2b}
                        </div>
                        <div className="text-[11px] text-slate-500">{row.tgl_sp2b}</div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-mono text-slate-700">{row.no_sp3b}</div>
                        <div className="text-[11px] text-slate-400">
                          {row.tgl_sp3b || "-"}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-semibold text-slate-800">{row.nm_skpd}</div>
                        <div className="text-[11px] text-slate-500">
                          {row.nm_unit || "-"}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="font-bold text-[#88131A]">{row.jenis}</span>
                        <div className="text-[10px] text-slate-500">
                          Tahap {row.tahap}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 max-w-xs text-[11px] text-slate-700">
                        {row.keterangan || "-"}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-emerald-700">
                        {formatRupiah(row.pendapatan)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-semibold text-amber-700">
                        {formatRupiah(row.belanja)}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        {row.verif === "1" ? (
                          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Terverifikasi
                          </span>
                        ) : (
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Belum
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-extrabold">
                <tr>
                  <td colSpan={6} className="py-3 px-2 text-right text-xs text-slate-800">
                    TOTAL ({filteredItems.length} Dokumen):
                  </td>
                  <td className="py-3 px-2 text-right text-xs text-emerald-800">
                    {formatRupiah(totalPendapatan)}
                  </td>
                  <td className="py-3 px-2 text-right text-xs text-amber-800">
                    {formatRupiah(totalBelanja)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
