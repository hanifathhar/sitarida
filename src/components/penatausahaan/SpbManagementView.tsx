"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  FileCheck,
  FileText,
  Plus,
  Search,
  Calendar,
  Trash2,
  Pencil,
  CheckCircle2,
  X,
  Lock,
  ShieldCheck,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import ActionBanner, { ActionFeedback } from "@/components/ui/ActionBanner";
import PaginationBar from "@/components/ui/PaginationBar";
import ConfirmDeleteDialog from "@/components/ui/ConfirmDeleteDialog";

interface OpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  singkatan?: string | null;
}

interface Sp2bItem {
  id: string;
  tahunAnggaran: number;
  no_sp2b: string;
  tgl_sp2b: string;
  sp3bId?: string | null;
  no_sp3b: string;
  tgl_sp3b?: string | null;
  opdId: string;
  kd_skpd: string;
  nm_skpd: string;
  unitKerjaId?: string | null;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  bulan?: number | null;
  tahap: string;
  pendapatan: number;
  belanja: number;
  jenis: string;
  verif: string;
  tgl_verif?: string | null;
  verifikatorNama?: string | null;
  rincianPendapatan?: Sp3bDetailRow[];
  rincianBelanja?: Sp3bDetailRow[];
}

interface Sp3bDetailRow {
  id?: string;
  kd_sub_kegiatan?: string;
  nm_sub_kegiatan?: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
}

interface Sp3bRefItem {
  id: string;
  no_sp3b: string;
  tgl_sp3b: string;
  opdId: string;
  kd_skpd: string;
  nm_skpd: string;
  unitKerjaId?: string | null;
  kd_unit?: string | null;
  nm_unit?: string | null;
  keterangan?: string | null;
  bulan?: number | null;
  tahap: string;
  pendapatan: number;
  belanja: number;
  jenis: string;
  status: string;
  rincianPendapatan?: Sp3bDetailRow[];
  rincianBelanja?: Sp3bDetailRow[];
}

const JENIS_OPTIONS = ["JKN", "BOK", "BOS"] as const;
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

export default function SpbManagementView() {
  const [tahunAnggaran, setTahunAnggaran] = useState(2026);
  const [opdList, setOpdList] = useState<OpdItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [spbList, setSpbList] = useState<Sp2bItem[]>([]);
  const [summary, setSummary] = useState({
    count: 0,
    countVerified: 0,
    countUnverified: 0,
    totalPendapatan: 0,
    totalBelanja: 0,
  });

  // Filters
  const [filterOpd, setFilterOpd] = useState("ALL");
  const [filterJenis, setFilterJenis] = useState("ALL");
  const [filterVerif, setFilterVerif] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Feedback & Delete
  const [banner, setBanner] = useState<ActionFeedback | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Sp2bItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  // Modal Pilih SP3B
  const [showSp3bModal, setShowSp3bModal] = useState(false);
  const [loadingSp3bModal, setLoadingSp3bModal] = useState(false);
  const [sp3bRefList, setSp3bRefList] = useState<Sp3bRefItem[]>([]);
  const [sp3bSearch, setSp3bSearch] = useState("");
  const [sp3bFilterOpd, setSp3bFilterOpd] = useState("ALL");
  const [sp3bFilterJenis, setSp3bFilterJenis] = useState("ALL");

  // Modal Form SPB
  const [showFormModal, setShowFormModal] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    no_sp2b: "",
    tgl_sp2b: new Date().toISOString().split("T")[0],
    sp3bId: "",
    no_sp3b: "",
    tgl_sp3b: "",
    opdId: "",
    kd_skpd: "",
    nm_skpd: "",
    unitKerjaId: "",
    kd_unit: "",
    nm_unit: "",
    keterangan: "",
    bulan: new Date().getMonth() + 1,
    tahap: "1",
    pendapatan: 0,
    belanja: 0,
    jenis: "JKN",
  });
  const [detailPendapatan, setDetailPendapatan] = useState<Sp3bDetailRow[]>([]);
  const [detailBelanja, setDetailBelanja] = useState<Sp3bDetailRow[]>([]);

  useEffect(() => {
    initScopeAndList();
  }, []);

  async function initScopeAndList() {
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
    fetchSpbList();
  }

  useEffect(() => {
    fetchSpbList();
  }, [filterOpd, filterJenis, filterVerif]);

  async function fetchSpbList() {
    setLoadingList(true);
    try {
      const params = new URLSearchParams({
        tahun: String(tahunAnggaran),
      });
      if (filterOpd !== "ALL") params.append("kd_skpd", filterOpd);
      if (filterJenis !== "ALL") params.append("jenis", filterJenis);
      if (filterVerif !== "ALL") params.append("verif", filterVerif);
      if (searchQuery.trim()) params.append("q", searchQuery.trim());

      const res = await fetch(`/api/penatausahaan/spb?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setSpbList(json.data.items || []);
        setSummary(
          json.data.summary || {
            count: 0,
            countVerified: 0,
            countUnverified: 0,
            totalPendapatan: 0,
            totalBelanja: 0,
          }
        );
        setCurrentPage(1);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat daftar SPB.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat memuat daftar SPB.",
      });
    } finally {
      setLoadingList(false);
    }
  }

  async function handleOpenSp3bModal() {
    setSp3bSearch("");
    setSp3bFilterOpd("ALL");
    setSp3bFilterJenis("ALL");
    setShowSp3bModal(true);
    setLoadingSp3bModal(true);
    try {
      const params = new URLSearchParams({
        type: "sp3b-terbit",
        tahun: String(tahunAnggaran),
      });
      const res = await fetch(`/api/penatausahaan/spb/referensi?${params.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setSp3bRefList(json.data);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat daftar SP3B tersedia.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Gagal menghubungi server saat memuat daftar SP3B.",
      });
    } finally {
      setLoadingSp3bModal(false);
    }
  }

  async function fetchNextNoSpb(jenis: string, kdUnit?: string | null, kdSkpd?: string) {
    try {
      const params = new URLSearchParams({
        type: "next-no",
        tahun: String(tahunAnggaran),
        jenis,
      });
      if (kdUnit) params.append("kd_unit", kdUnit);
      if (kdSkpd) params.append("kd_skpd", kdSkpd);
      const res = await fetch(`/api/penatausahaan/spb/referensi?${params.toString()}`);
      const json = await res.json();
      return (
        json?.data?.generatedNo ||
        `00001/${kdUnit || kdSkpd || "0.00"}/SPB/${jenis}/${tahunAnggaran}`
      );
    } catch {
      return `00001/${kdUnit || kdSkpd || "0.00"}/SPB/${jenis}/${tahunAnggaran}`;
    }
  }

  async function handleSelectSp3b(sp3b: Sp3bRefItem) {
    setShowSp3bModal(false);
    setEditingId(null);
    const today = new Date().toISOString().split("T")[0];
    const generatedNo = await fetchNextNoSpb(
      sp3b.jenis,
      sp3b.kd_unit,
      sp3b.kd_skpd
    );

    setFormData({
      no_sp2b: generatedNo,
      tgl_sp2b: today,
      sp3bId: sp3b.id,
      no_sp3b: sp3b.no_sp3b,
      tgl_sp3b: sp3b.tgl_sp3b,
      opdId: sp3b.opdId,
      kd_skpd: sp3b.kd_skpd,
      nm_skpd: sp3b.nm_skpd,
      unitKerjaId: sp3b.unitKerjaId || "",
      kd_unit: sp3b.kd_unit || "",
      nm_unit: sp3b.nm_unit || "",
      keterangan: sp3b.keterangan || "",
      bulan: sp3b.bulan || new Date().getMonth() + 1,
      tahap: sp3b.tahap || "1",
      pendapatan: sp3b.pendapatan,
      belanja: sp3b.belanja,
      jenis: sp3b.jenis,
    });
    setDetailPendapatan(sp3b.rincianPendapatan || []);
    setDetailBelanja(sp3b.rincianBelanja || []);
    setShowFormModal(true);
  }

  function handleEditSpb(item: Sp2bItem) {
    setEditingId(item.id);
    setFormData({
      no_sp2b: item.no_sp2b,
      tgl_sp2b: item.tgl_sp2b,
      sp3bId: item.sp3bId || "",
      no_sp3b: item.no_sp3b,
      tgl_sp3b: item.tgl_sp3b || "",
      opdId: item.opdId,
      kd_skpd: item.kd_skpd,
      nm_skpd: item.nm_skpd,
      unitKerjaId: item.unitKerjaId || "",
      kd_unit: item.kd_unit || "",
      nm_unit: item.nm_unit || "",
      keterangan: item.keterangan || "",
      bulan: item.bulan || 1,
      tahap: item.tahap || "1",
      pendapatan: item.pendapatan,
      belanja: item.belanja,
      jenis: item.jenis,
    });
    setDetailPendapatan(item.rincianPendapatan || []);
    setDetailBelanja(item.rincianBelanja || []);
    setShowFormModal(true);
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setSavingForm(true);
    setBanner(null);
    try {
      const res = await fetch("/api/penatausahaan/spb", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId || undefined,
          tahunAnggaran,
          ...formData,
          unitKerjaId: formData.unitKerjaId || null,
          kd_unit: formData.kd_unit || null,
          nm_unit: formData.nm_unit || null,
          sp3bId: formData.sp3bId || null,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: json.message || "Dokumen SPB berhasil disimpan.",
        });
        setShowFormModal(false);
        fetchSpbList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal menyimpan dokumen SPB.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat menyimpan dokumen SPB.",
      });
    } finally {
      setSavingForm(false);
    }
  }

  async function handleToggleVerify(item: Sp2bItem) {
    const targetVerif = item.verif === "1" ? "0" : "1";
    setVerifyingId(item.id);
    setBanner(null);
    try {
      const res = await fetch("/api/penatausahaan/spb", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, verif: targetVerif }),
      });
      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: json.message,
        });
        fetchSpbList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memperbarui verifikasi SPB.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat verifikasi SPB.",
      });
    } finally {
      setVerifyingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/penatausahaan/spb/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: json.message || "Dokumen SPB berhasil dihapus.",
        });
        setDeleteTarget(null);
        fetchSpbList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal menghapus SPB.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat menghapus SPB.",
      });
    } finally {
      setDeleting(false);
    }
  }

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return spbList;
    return spbList.filter(
      (item) =>
        item.no_sp2b.toLowerCase().includes(q) ||
        item.no_sp3b.toLowerCase().includes(q) ||
        item.nm_skpd.toLowerCase().includes(q) ||
        (item.nm_unit || "").toLowerCase().includes(q) ||
        (item.keterangan || "").toLowerCase().includes(q)
    );
  }, [spbList, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, safePage, pageSize]);

  const filteredSp3bRef = useMemo(() => {
    const q = sp3bSearch.trim().toLowerCase();
    return sp3bRefList.filter((s) => {
      if (sp3bFilterOpd !== "ALL" && s.kd_skpd !== sp3bFilterOpd) return false;
      if (sp3bFilterJenis !== "ALL" && s.jenis !== sp3bFilterJenis) return false;
      if (!q) return true;
      return (
        s.no_sp3b.toLowerCase().includes(q) ||
        s.nm_skpd.toLowerCase().includes(q) ||
        (s.nm_unit || "").toLowerCase().includes(q) ||
        (s.keterangan || "").toLowerCase().includes(q)
      );
    });
  }, [sp3bRefList, sp3bSearch, sp3bFilterOpd, sp3bFilterJenis]);

  return (
    <div className="space-y-6">
      <ActionBanner feedback={banner} onDismiss={() => setBanner(null)} />

      {/* Header Utama */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border bg-rose-50 text-[#88131A] border-rose-200">
                SPB / SP2B
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Tahun Anggaran {tahunAnggaran}
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              Pembuatan Surat Pengesahan Belanja (SPB)
            </h1>
            <p className="text-xs text-slate-500">
              Penerbitan dokumen SPB (trhsp2b) berdasarkan dokumen SP3B yang belum diproses (status 0).
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenSp3bModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat SPB Baru (Pilih SP3B)</span>
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
            <div className="text-[11px] font-medium text-slate-500">
              Total Dokumen SPB
            </div>
            <div className="text-lg font-black text-slate-900 mt-1">
              {summary.count}{" "}
              <span className="text-xs font-semibold text-slate-400">Berkas</span>
            </div>
          </div>

          <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/60">
            <div className="text-[11px] font-medium text-emerald-800">
              Total Pendapatan SPB
            </div>
            <div className="text-lg font-black text-emerald-900 mt-1">
              {formatRupiah(summary.totalPendapatan)}
            </div>
          </div>

          <div className="p-3.5 bg-red-50/40 rounded-xl border border-red-200/60">
            <div className="text-[11px] font-medium text-[#88131A]">
              Total Belanja SPB
            </div>
            <div className="text-lg font-black text-[#88131A] mt-1">
              {formatRupiah(summary.totalBelanja)}
            </div>
          </div>

          <div className="p-3.5 bg-amber-50/40 rounded-xl border border-amber-200/60">
            <div className="text-[11px] font-medium text-amber-800">
              Status Verifikasi
            </div>
            <div className="text-sm font-black text-amber-900 mt-1">
              {summary.countVerified} Terverifikasi / {summary.countUnverified} Belum
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={filterOpd}
              onChange={(e) => setFilterOpd(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none max-w-xs"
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
              {JENIS_OPTIONS.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>

            <select
              value={filterVerif}
              onChange={(e) => setFilterVerif(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#5E0E14] focus:outline-none"
            >
              <option value="ALL">Semua Verifikasi</option>
              <option value="0">Belum Verifikasi (0)</option>
              <option value="1">Terverifikasi (1)</option>
            </select>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari no SPB, no SP3B, OPD..."
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
            />
          </div>
        </div>
      </div>

      {/* Tabel SPB */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loadingList ? (
          <div className="py-20 text-center text-xs text-slate-400">
            Memuat daftar dokumen SPB...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="py-20 text-center space-y-3">
            <FileCheck className="w-10 h-10 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">
              Belum ada dokumen SPB
            </div>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Klik tombol &quot;Buat SPB Baru (Pilih SP3B)&quot; untuk memproses dokumen SP3B menjadi SPB.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">No</th>
                  <th className="py-3.5 px-4">Nomor & Tgl SPB</th>
                  <th className="py-3.5 px-4">Nomor & Tgl SP3B</th>
                  <th className="py-3.5 px-4">OPD / Unit</th>
                  <th className="py-3.5 px-4 text-center">Jenis / Tahap</th>
                  <th className="py-3.5 px-4 text-right">Pendapatan (Rp)</th>
                  <th className="py-3.5 px-4 text-right">Belanja (Rp)</th>
                  <th className="py-3.5 px-4 text-center">Verifikasi</th>
                  <th className="py-3.5 px-4 text-center w-36">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedList.map((item, idx) => {
                  const noUrut = (safePage - 1) * pageSize + idx + 1;
                  const isVerified = item.verif === "1";
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 text-center font-mono text-slate-400 text-[11px]">
                        {noUrut}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-slate-900">
                          {item.no_sp2b}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                          <Calendar className="w-3 h-3" />
                          <span>{item.tgl_sp2b}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-semibold text-[#88131A]">
                          {item.no_sp3b}
                        </div>
                        {item.tgl_sp3b && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {item.tgl_sp3b}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-800 line-clamp-1">
                          {item.nm_skpd}
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">
                          {item.nm_unit || "-"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-[#88131A] border border-rose-200">
                            {item.jenis}
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                            Tahap {item.tahap}
                          </span>
                        </div>
                        {item.bulan && (
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {BULAN_NAMES[item.bulan - 1] || `Bulan ${item.bulan}`}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                        {formatRupiah(item.pendapatan)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-amber-700">
                        {formatRupiah(item.belanja)}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                            <Lock className="w-3 h-3" />
                            Terverifikasi (1)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                            Belum Verif (0)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            disabled={verifyingId === item.id}
                            onClick={() => handleToggleVerify(item)}
                            title={
                              isVerified
                                ? "Batalkan Verifikasi"
                                : "Verifikasi Dokumen SPB"
                            }
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              isVerified
                                ? "text-amber-700 hover:bg-amber-50"
                                : "text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            {isVerified ? (
                              <RotateCcw className="w-4 h-4" />
                            ) : (
                              <ShieldCheck className="w-4 h-4" />
                            )}
                          </button>
                          {!isVerified && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleEditSpb(item)}
                                title="Edit SPB"
                                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#5E0E14] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                title="Hapus SPB"
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filteredList.length > 0 && (
          <div className="border-t border-slate-100 px-4 py-3">
            <PaginationBar
              page={safePage}
              totalPages={totalPages}
              total={filteredList.length}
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

      {/* MODAL PILIH DOKUMEN SP3B (status = 0) */}
      {showSp3bModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[88vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Pilih Dokumen SP3B (Belum SP2B)
                </h3>
                <p className="text-xs text-slate-500">
                  Menampilkan dokumen SP3B berstatus 0 (Belum SP2B) untuk diterbitkan SPB.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSp3bModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={sp3bSearch}
                  onChange={(e) => setSp3bSearch(e.target.value)}
                  placeholder="Cari nomor SP3B, OPD, unit, keterangan..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs focus:border-[#5E0E14] focus:outline-none"
                />
              </div>
              <select
                value={sp3bFilterOpd}
                onChange={(e) => setSp3bFilterOpd(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 max-w-xs"
              >
                <option value="ALL">Semua OPD</option>
                {opdList.map((o) => (
                  <option key={o.id} value={o.kd_skpd}>
                    {o.kd_skpd} - {o.singkatan || o.nm_skpd}
                  </option>
                ))}
              </select>
              <select
                value={sp3bFilterJenis}
                onChange={(e) => setSp3bFilterJenis(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
              >
                <option value="ALL">Semua Jenis</option>
                {JENIS_OPTIONS.map((j) => (
                  <option key={j} value={j}>
                    {j}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {loadingSp3bModal ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Memuat daftar SP3B tersedia...
                </div>
              ) : filteredSp3bRef.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Tidak ada dokumen SP3B yang siap diproses menjadi SPB.
                </div>
              ) : (
                filteredSp3bRef.map((sp3b) => (
                  <div
                    key={sp3b.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 hover:border-[#5E0E14]"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] font-bold text-[#88131A] bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                          {sp3b.kd_skpd}
                        </span>
                        <span className="text-xs font-bold text-slate-800">
                          {sp3b.nm_skpd}
                        </span>
                        {sp3b.nm_unit && (
                          <span className="text-[11px] text-slate-500">
                            • {sp3b.nm_unit}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-slate-900">
                          {sp3b.no_sp3b}
                        </span>
                        <span className="rounded bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-bold text-[#88131A]">
                          {sp3b.jenis}
                        </span>
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          Tahap {sp3b.tahap}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          Tgl: {sp3b.tgl_sp3b}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-[11px]">
                        <span className="text-emerald-700 font-bold">
                          Pendapatan: {formatRupiah(sp3b.pendapatan)}
                        </span>
                        <span className="text-amber-700 font-bold">
                          Belanja: {formatRupiah(sp3b.belanja)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectSp3b(sp3b)}
                      className="shrink-0 rounded-xl bg-[#5E0E14] px-4 py-2 text-xs font-bold text-white hover:bg-[#46090E] cursor-pointer"
                    >
                      Pilih SP3B
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL FORM PEMBUATAN / EDIT SPB (trhsp2b) */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveForm}
            className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? "Edit Dokumen SPB" : "Terbitkan Dokumen SPB Baru"}
                </h3>
                <p className="text-xs text-slate-500">
                  {formData.kd_skpd} — {formData.nm_skpd}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nomor SPB (no_sp2b) <span className="text-rose-600">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={formData.no_sp2b}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, no_sp2b: e.target.value }))
                      }
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs font-bold text-slate-900 focus:border-[#5E0E14] focus:outline-none"
                    />
                    {!editingId && (
                      <button
                        type="button"
                        onClick={async () => {
                          const no = await fetchNextNoSpb(
                            formData.jenis,
                            formData.kd_unit,
                            formData.kd_skpd
                          );
                          setFormData((prev) => ({ ...prev, no_sp2b: no }));
                        }}
                        title="Generate ulang nomor SPB"
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tanggal SPB (tgl_sp2b) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.tgl_sp2b}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, tgl_sp2b: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#5E0E14] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Nomor & Tanggal SP3B Asal
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${formData.no_sp3b} (${formData.tgl_sp3b})`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Unit Kerja
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={
                      formData.kd_unit
                        ? `${formData.kd_unit} - ${formData.nm_unit}`
                        : formData.nm_skpd
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Jenis / Tahap / Bulan
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={`${formData.jenis} • Tahap ${formData.tahap} • ${
                      BULAN_NAMES[(formData.bulan || 1) - 1] || `Bulan ${formData.bulan}`
                    }`}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
                  />
                </div>

                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[11px] font-semibold text-emerald-800">
                    Nilai Pendapatan
                  </div>
                  <div className="text-base font-black text-emerald-900 mt-0.5">
                    {formatRupiah(formData.pendapatan)}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[11px] font-semibold text-amber-800">
                    Nilai Belanja
                  </div>
                  <div className="text-base font-black text-amber-900 mt-0.5">
                    {formatRupiah(formData.belanja)}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Keterangan
                  </label>
                  <textarea
                    rows={3}
                    value={formData.keterangan}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        keterangan: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-[#5E0E14] focus:outline-none"
                  />
                </div>
              </div>

              {/* DETAIL PENDAPATAN SP3B */}
              <div className="rounded-xl border border-emerald-200 bg-white overflow-hidden">
                <div className="bg-emerald-50/70 px-4 py-2.5 border-b border-emerald-200 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-emerald-900">
                    Detail Pendapatan SP3B ({detailPendapatan.length} item)
                  </span>
                  <span className="text-xs font-bold text-emerald-800">
                    Total: {formatRupiah(formData.pendapatan)}
                  </span>
                </div>
                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2 w-10 text-center">No</th>
                        <th className="px-3 py-2">Sub Kegiatan</th>
                        <th className="px-3 py-2">Kode & Nama Rekening</th>
                        <th className="px-3 py-2 text-right">Nilai (Rp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailPendapatan.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-[11px] text-slate-400">
                            Tidak ada rincian pendapatan pada SP3B ini.
                          </td>
                        </tr>
                      ) : (
                        detailPendapatan.map((row, i) => (
                          <tr key={`${row.kd_rek6}-${i}`}>
                            <td className="px-3 py-2 text-center font-mono text-[11px] text-slate-400">
                              {i + 1}
                            </td>
                            <td className="px-3 py-2 text-[11px]">
                              {row.kd_sub_kegiatan ? (
                                <>
                                  <span className="font-mono font-semibold text-slate-700">
                                    {row.kd_sub_kegiatan}
                                  </span>
                                  <div className="text-slate-500">{row.nm_sub_kegiatan}</div>
                                </>
                              ) : (
                                "-"
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <span className="font-mono font-bold text-slate-800">
                                {row.kd_rek6}
                              </span>
                              <div className="text-[11px] text-slate-500">{row.nm_rek6}</div>
                            </td>
                            <td className="px-3 py-2 text-right font-bold text-emerald-700">
                              {formatRupiah(row.nilai)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* DETAIL BELANJA SP3B */}
              <div className="rounded-xl border border-amber-200 bg-white overflow-hidden">
                <div className="bg-amber-50/70 px-4 py-2.5 border-b border-amber-200 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-amber-900">
                    Detail Belanja SP3B ({detailBelanja.length} item)
                  </span>
                  <span className="text-xs font-bold text-amber-800">
                    Total: {formatRupiah(formData.belanja)}
                  </span>
                </div>
                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2 w-10 text-center">No</th>
                        <th className="px-3 py-2">Sub Kegiatan</th>
                        <th className="px-3 py-2">Kode & Nama Rekening</th>
                        <th className="px-3 py-2 text-right">Nilai (Rp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {detailBelanja.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-4 text-center text-[11px] text-slate-400">
                            Tidak ada rincian belanja pada SP3B ini.
                          </td>
                        </tr>
                      ) : (
                        detailBelanja.map((row, i) => (
                          <tr key={`${row.kd_sub_kegiatan}-${row.kd_rek6}-${i}`}>
                            <td className="px-3 py-2 text-center font-mono text-[11px] text-slate-400">
                              {i + 1}
                            </td>
                            <td className="px-3 py-2 text-[11px]">
                              <span className="font-mono font-semibold text-slate-700">
                                {row.kd_sub_kegiatan}
                              </span>
                              <div className="text-slate-500">{row.nm_sub_kegiatan}</div>
                            </td>
                            <td className="px-3 py-2">
                              <span className="font-mono font-bold text-slate-800">
                                {row.kd_rek6}
                              </span>
                              <div className="text-[11px] text-slate-500">{row.nm_rek6}</div>
                            </td>
                            <td className="px-3 py-2 text-right font-bold text-amber-700">
                              {formatRupiah(row.nilai)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setShowFormModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="inline-flex items-center gap-2 rounded-xl bg-[#5E0E14] px-5 py-2 text-xs font-bold text-white hover:bg-[#46090E] disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{savingForm ? "Menyimpan..." : "Simpan SPB"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Hapus Dokumen SPB"
        description={`Apakah Anda yakin ingin menghapus ${deleteTarget?.no_sp2b}? Status SP3B terkait akan dikembalikan menjadi 0 (Belum SP2B).`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
