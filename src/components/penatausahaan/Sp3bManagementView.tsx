"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Building2,
  GitBranch,
  FileText,
  DollarSign,
  Plus,
  Search,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Trash2,
  Pencil,
  CheckCircle2,
  X,
  Lock,
  Coins,
  TrendingUp,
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

interface UnitItem {
  id: string;
  opdId: string;
  kd_unit: string;
  nm_unit: string;
}

interface Sp3bItem {
  id: string;
  tahunAnggaran: number;
  no_sp3b: string;
  tgl_sp3b: string;
  kd_skpd: string;
  nm_skpd: string;
  opdId: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  unitKerjaId?: string | null;
  keterangan?: string | null;
  bulan?: number | null;
  tahap: string;
  pendapatan: number;
  belanja: number;
  jenis: string;
  status: string;
  pendapatanCount: number;
  belanjaCount: number;
}

interface PendapatanRow {
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
}

interface BelanjaRow {
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
  pagu?: number;
  sisaPagu?: number;
}

interface RefPendapatanRek {
  id: string;
  kd_rek6: string;
  nm_rek6: string;
}

interface RefSubKegiatan {
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
}

interface RefBelanjaItem {
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  pagu: number;
  realisasiLalu: number;
  sisaPagu: number;
}

const JENIS_OPTIONS = ["JKN", "BOK", "BOS"] as const;
const TAHAP_OPTIONS = ["1", "2", "3", "4"] as const;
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

export default function Sp3bManagementView() {
  const [loadingScope, setLoadingScope] = useState(true);
  const [tahunAnggaran, setTahunAnggaran] = useState(2026);
  const [isCrossOpd, setIsCrossOpd] = useState(false);
  const [opdList, setOpdList] = useState<OpdItem[]>([]);
  const [unitList, setUnitList] = useState<UnitItem[]>([]);

  // Navigasi bertingkat sama persis dengan SPP: 1 = OPD, 2 = Unit, 3 = Daftar SP3B, 4 = Pengisian SP3B
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedOpd, setSelectedOpd] = useState<OpdItem | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<UnitItem | null>(null);
  const [searchOpd, setSearchOpd] = useState("");
  const [searchUnit, setSearchUnit] = useState("");

  // List state
  const [loadingList, setLoadingList] = useState(false);
  const [sp3bList, setSp3bList] = useState<Sp3bItem[]>([]);
  const [summary, setSummary] = useState({
    count: 0,
    totalPendapatan: 0,
    totalBelanja: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [filterJenis, setFilterJenis] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Feedback & Delete
  const [banner, setBanner] = useState<ActionFeedback | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Sp3bItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state (3 tabel: trhsp3b, trdsp3b_pendapatan, trdsp3b_belanja)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [formHeader, setFormHeader] = useState({
    no_sp3b: "",
    tgl_sp3b: new Date().toISOString().split("T")[0],
    unitKerjaId: "",
    kd_unit: "",
    nm_unit: "",
    jenis: "JKN",
    tahap: "1",
    bulan: new Date().getMonth() + 1,
    keterangan: "",
    status: "0",
  });
  const [pendapatanRows, setPendapatanRows] = useState<PendapatanRow[]>([]);
  const [belanjaRows, setBelanjaRows] = useState<BelanjaRow[]>([]);

  // Picker modals
  const [showPendapatanModal, setShowPendapatanModal] = useState(false);
  const [loadingPendRef, setLoadingPendRef] = useState(false);
  const [pendRefList, setPendRefList] = useState<RefPendapatanRek[]>([]);
  const [subKegRefList, setSubKegRefList] = useState<RefSubKegiatan[]>([]);
  const [pendSearch, setPendSearch] = useState("");

  const [showBelanjaModal, setShowBelanjaModal] = useState(false);
  const [loadingBelRef, setLoadingBelRef] = useState(false);
  const [belRefList, setBelRefList] = useState<RefBelanjaItem[]>([]);
  const [belSearch, setBelSearch] = useState("");

  useEffect(() => {
    fetchScopeData();
  }, []);

  async function fetchScopeData() {
    setLoadingScope(true);
    try {
      const res = await fetch("/api/penatausahaan/sp3b?scope=true");
      const json = await res.json();
      if (json.success && json.data) {
        const { session, opds, units } = json.data;
        setTahunAnggaran(session.tahunAnggaran || 2026);
        setIsCrossOpd(Boolean(session.isCrossOpd));
        setOpdList(opds || []);
        setUnitList(units || []);

        if (opds && opds.length === 1 && !session.isCrossOpd) {
          const onlyOpd = opds[0];
          setSelectedOpd(onlyOpd);
          const opdUnits = (units || []).filter((u: UnitItem) => u.opdId === onlyOpd.id);
          if (opdUnits.length === 1) {
            setSelectedUnit(opdUnits[0]);
            setCurrentStep(3);
          } else {
            setCurrentStep(2);
          }
        } else {
          setCurrentStep(1);
        }
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat data OPD/Unit SP3B.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Gagal menghubungi server saat memuat scope SP3B.",
      });
    } finally {
      setLoadingScope(false);
    }
  }

  useEffect(() => {
    if (currentStep === 3 && selectedOpd) {
      fetchSp3bList();
    }
  }, [currentStep, selectedOpd, selectedUnit, filterJenis, filterStatus, tahunAnggaran]);

  async function fetchSp3bList() {
    if (!selectedOpd) return;
    setLoadingList(true);
    try {
      const params = new URLSearchParams({
        tahun: String(tahunAnggaran),
        opdId: selectedOpd.id,
      });
      if (selectedUnit?.id) params.append("unitKerjaId", selectedUnit.id);
      if (filterJenis !== "ALL") params.append("jenis", filterJenis);
      if (filterStatus !== "ALL") params.append("status", filterStatus);
      if (searchQuery.trim()) params.append("q", searchQuery.trim());

      const res = await fetch(`/api/penatausahaan/sp3b?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setSp3bList(json.data.items || []);
        setSummary(
          json.data.summary || { count: 0, totalPendapatan: 0, totalBelanja: 0 }
        );
        setCurrentPage(1);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat daftar SP3B.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat memuat daftar SP3B.",
      });
    } finally {
      setLoadingList(false);
    }
  }

  const filteredOpds = useMemo(() => {
    const q = searchOpd.trim().toLowerCase();
    if (!q) return opdList;
    return opdList.filter(
      (o) =>
        o.kd_skpd.toLowerCase().includes(q) ||
        o.nm_skpd.toLowerCase().includes(q) ||
        (o.singkatan || "").toLowerCase().includes(q)
    );
  }, [opdList, searchOpd]);

  const availableUnits = useMemo(() => {
    if (!selectedOpd) return [];
    return unitList.filter((u) => u.opdId === selectedOpd.id);
  }, [unitList, selectedOpd]);

  const filteredSubUnits = useMemo(() => {
    const q = searchUnit.trim().toLowerCase();
    if (!q) return availableUnits;
    return availableUnits.filter(
      (u) =>
        u.kd_unit.toLowerCase().includes(q) ||
        u.nm_unit.toLowerCase().includes(q)
    );
  }, [availableUnits, searchUnit]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sp3bList;
    return sp3bList.filter(
      (item) =>
        item.no_sp3b.toLowerCase().includes(q) ||
        (item.keterangan || "").toLowerCase().includes(q) ||
        (item.nm_unit || "").toLowerCase().includes(q)
    );
  }, [sp3bList, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedList = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, safeCurrentPage, pageSize]);

  function handleSelectAndNextOpd(opd: OpdItem) {
    setSelectedOpd(opd);
    setSelectedUnit(null);
    setSearchUnit("");
    setCurrentStep(2);
  }

  function handleSelectAndNextUnit(unit: UnitItem | null) {
    setSelectedUnit(unit);
    setCurrentStep(3);
  }

  async function fetchNextNoSp3b(jenis: string, kdUnit?: string) {
    if (!selectedOpd) return "";
    try {
      const params = new URLSearchParams({
        type: "next-no",
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd.kd_skpd,
        jenis,
      });
      if (kdUnit) params.append("kd_unit", kdUnit);
      const res = await fetch(
        `/api/penatausahaan/sp3b/referensi?${params.toString()}`
      );
      const json = await res.json();
      return (
        json?.data?.generatedNo ||
        `900/00001/${kdUnit || selectedOpd.kd_skpd}/SP3B/${jenis}/${tahunAnggaran}`
      );
    } catch {
      return `900/00001/${kdUnit || selectedOpd.kd_skpd}/SP3B/${jenis}/${tahunAnggaran}`;
    }
  }

  async function handleCreateNew() {
    if (!selectedOpd) return;
    setEditingId(null);
    const defaultUnit = selectedUnit || availableUnits[0] || null;
    const today = new Date().toISOString().split("T")[0];
    const defaultJenis = "JKN";
    const generatedNo = await fetchNextNoSp3b(
      defaultJenis,
      defaultUnit?.kd_unit || selectedOpd.kd_skpd
    );

    setFormHeader({
      no_sp3b: generatedNo,
      tgl_sp3b: today,
      unitKerjaId: defaultUnit?.id || "",
      kd_unit: defaultUnit?.kd_unit || "",
      nm_unit: defaultUnit?.nm_unit || "",
      jenis: defaultJenis,
      tahap: "1",
      bulan: new Date().getMonth() + 1,
      keterangan: "",
      status: "0",
    });
    setPendapatanRows([]);
    setBelanjaRows([]);
    setCurrentStep(4);
  }

  async function handleEditItem(item: Sp3bItem) {
    setEditingId(item.id);
    setLoadingDetail(true);
    setCurrentStep(4);
    try {
      const res = await fetch(`/api/penatausahaan/sp3b/${item.id}`);
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        setFormHeader({
          no_sp3b: d.no_sp3b,
          tgl_sp3b: d.tgl_sp3b,
          unitKerjaId: d.unitKerjaId || "",
          kd_unit: d.kd_unit || "",
          nm_unit: d.nm_unit || "",
          jenis: d.jenis || "JKN",
          tahap: d.tahap || "1",
          bulan: d.bulan || 1,
          keterangan: d.keterangan || "",
          status: d.status || "0",
        });
        setPendapatanRows(d.rincianPendapatan || []);
        setBelanjaRows(d.rincianBelanja || []);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat detail SP3B.",
        });
        setCurrentStep(3);
      }
    } catch {
      setBanner({
        type: "error",
        message: "Gagal menghubungi server saat memuat detail SP3B.",
      });
      setCurrentStep(3);
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleOpenPendapatanModal() {
    if (!selectedOpd) return;
    setPendSearch("");
    setShowPendapatanModal(true);
    setLoadingPendRef(true);
    try {
      const params = new URLSearchParams({
        type: "pendapatan",
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd.kd_skpd,
      });
      if (formHeader.kd_unit) params.append("kd_unit", formHeader.kd_unit);
      const res = await fetch(
        `/api/penatausahaan/sp3b/referensi?${params.toString()}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        setPendRefList(json.data.rekeningList || []);
        setSubKegRefList(json.data.subKegiatanList || []);
      }
    } catch {
      setBanner({
        type: "error",
        message: "Gagal memuat referensi rekening pendapatan.",
      });
    } finally {
      setLoadingPendRef(false);
    }
  }

  async function handleOpenBelanjaModal() {
    if (!selectedOpd) return;
    setBelSearch("");
    setShowBelanjaModal(true);
    setLoadingBelRef(true);
    try {
      const params = new URLSearchParams({
        type: "belanja",
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd.kd_skpd,
      });
      if (formHeader.kd_unit) params.append("kd_unit", formHeader.kd_unit);
      if (editingId) params.append("excludeSp3bId", editingId);
      const res = await fetch(
        `/api/penatausahaan/sp3b/referensi?${params.toString()}`
      );
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setBelRefList(json.data);
      }
    } catch {
      setBanner({
        type: "error",
        message: "Gagal memuat referensi anggaran belanja (trdrka).",
      });
    } finally {
      setLoadingBelRef(false);
    }
  }

  const filteredPendRef = useMemo(() => {
    const q = pendSearch.trim().toLowerCase();
    if (!q) return pendRefList;
    return pendRefList.filter(
      (r) =>
        r.kd_rek6.toLowerCase().includes(q) ||
        r.nm_rek6.toLowerCase().includes(q)
    );
  }, [pendRefList, pendSearch]);

  const filteredBelRef = useMemo(() => {
    const q = belSearch.trim().toLowerCase();
    if (!q) return belRefList;
    return belRefList.filter(
      (r) =>
        r.kd_rek6.toLowerCase().includes(q) ||
        r.nm_rek6.toLowerCase().includes(q) ||
        r.kd_sub_kegiatan.toLowerCase().includes(q) ||
        r.nm_sub_kegiatan.toLowerCase().includes(q)
    );
  }, [belRefList, belSearch]);

  const totalPendapatanForm = useMemo(
    () => pendapatanRows.reduce((s, r) => s + (Number(r.nilai) || 0), 0),
    [pendapatanRows]
  );

  const totalBelanjaForm = useMemo(
    () => belanjaRows.reduce((s, r) => s + (Number(r.nilai) || 0), 0),
    [belanjaRows]
  );

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOpd) return;
    setSavingForm(true);
    setBanner(null);
    try {
      const res = await fetch("/api/penatausahaan/sp3b", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingId || undefined,
          tahunAnggaran,
          no_sp3b: formHeader.no_sp3b,
          tgl_sp3b: formHeader.tgl_sp3b,
          opdId: selectedOpd.id,
          kd_skpd: selectedOpd.kd_skpd,
          nm_skpd: selectedOpd.nm_skpd,
          unitKerjaId: formHeader.unitKerjaId || null,
          kd_unit: formHeader.kd_unit || null,
          nm_unit: formHeader.nm_unit || null,
          keterangan: formHeader.keterangan,
          bulan: formHeader.bulan,
          tahap: formHeader.tahap,
          jenis: formHeader.jenis,
          status: formHeader.status,
          rincianPendapatan: pendapatanRows,
          rincianBelanja: belanjaRows,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: json.message || "Dokumen SP3B berhasil disimpan.",
        });
        setCurrentStep(3);
        fetchSp3bList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal menyimpan dokumen SP3B.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat menyimpan dokumen SP3B.",
      });
    } finally {
      setSavingForm(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/penatausahaan/sp3b/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: json.message || "Dokumen SP3B berhasil dihapus.",
        });
        setDeleteTarget(null);
        fetchSp3bList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal menghapus SP3B.",
        });
      }
    } catch {
      setBanner({
        type: "error",
        message: "Koneksi bermasalah saat menghapus SP3B.",
      });
    } finally {
      setDeleting(false);
    }
  }

  const isLocked = formHeader.status === "1";

  return (
    <div className="space-y-6">
      {/* Action Banner Notification */}
      <ActionBanner feedback={banner} onDismiss={() => setBanner(null)} />

      {/* Header Halaman Utama (Sama persis dengan SPP) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border bg-rose-50 text-[#88131A] border-rose-200">
                SP3B
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Tahun Anggaran {tahunAnggaran}
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              Surat Permintaan Pengesahan Pendapatan dan Belanja (SP3B)
            </h1>
          </div>

          {/* OPD Selector Info jika sudah terpilih */}
          {selectedOpd && (
            <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <Building2 className="w-5 h-5 text-[#88131A] shrink-0" />
              <div className="text-left">
                <div className="text-[11px] font-extrabold text-slate-900 line-clamp-1">
                  [{selectedOpd.kd_skpd}] {selectedOpd.nm_skpd}
                </div>
                <div className="text-[10px] text-slate-500">
                  {selectedUnit
                    ? `Unit: [${selectedUnit.kd_unit}] ${selectedUnit.nm_unit}`
                    : "Seluruh Unit Kerja / SKPD Induk"}
                </div>
              </div>
              {(isCrossOpd || opdList.length > 1) && (
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="ml-2 px-2.5 py-1 text-[10px] font-bold text-[#88131A] hover:bg-red-50 rounded-lg border border-red-200 transition-colors cursor-pointer"
                >
                  Ganti
                </button>
              )}
            </div>
          )}
        </div>

        {/* Stepper Progress Bar (Sama persis dengan SPP) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
          {[
            { step: 1, label: "1. Pilih OPD", icon: Building2 },
            { step: 2, label: "2. Pilih Unit", icon: GitBranch },
            { step: 3, label: "3. Daftar SP3B", icon: FileText },
            { step: 4, label: "4. Pengisian SP3B", icon: DollarSign },
          ].map((s) => {
            const isDone = currentStep > s.step;
            const isCurrent = currentStep === s.step;
            const IconComp = s.icon;
            return (
              <button
                key={s.step}
                type="button"
                disabled={
                  s.step > currentStep &&
                  (!selectedOpd || (s.step === 3 && currentStep < 3))
                }
                onClick={() => {
                  if (s.step < currentStep) setCurrentStep(s.step as 1 | 2 | 3 | 4);
                }}
                className={`flex items-center gap-2.5 p-3 rounded-xl border transition-all text-left ${isCurrent
                  ? "bg-[#5E0E14] text-white border-[#5E0E14] shadow-md"
                  : isDone
                    ? "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                    : "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                  }`}
              >
                <div
                  className={`p-1.5 rounded-lg ${isCurrent
                    ? "bg-white/20 text-white"
                    : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-200 text-slate-500"
                    }`}
                >
                  <IconComp className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold truncate">
                    {s.label}
                  </div>
                  <div className="text-[10px] opacity-80 truncate">
                    {s.step === 1 &&
                      (selectedOpd ? selectedOpd.kd_skpd : "Belum dipilih")}
                    {s.step === 2 &&
                      (selectedUnit ? selectedUnit.kd_unit : "Seluruh Unit")}
                    {s.step === 3 && `${sp3bList.length} Dokumen`}
                    {s.step === 4 &&
                      (formHeader.no_sp3b ? formHeader.no_sp3b : "Formulir SP3B")}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* TAHAP 1: PILIH ORGANISASI PERANGKAT DAERAH (OPD)                */}
      {/* ============================================================== */}
      {currentStep === 1 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#991B1B]" />
                <span>Tahap 1: Pilih Perangkat Daerah (OPD)</span>
              </h2>
            </div>
          </div>

          {loadingScope ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Memeriksa hak akses OPD...
            </div>
          ) : (
            <div className="space-y-4">
              {/* Fitur Pencarian OPD */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchOpd}
                  onChange={(e) => setSearchOpd(e.target.value)}
                  placeholder="Cari OPD / SKPD berdasarkan nama atau kode..."
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#991B1B]/20 focus:border-[#991B1B]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-1 gap-3 max-h-[460px] overflow-y-auto p-1">
                {filteredOpds.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Tidak ada OPD yang sesuai dengan kata kunci pencarian &quot;{searchOpd}&quot;.
                  </div>
                ) : (
                  filteredOpds.map((opd) => {
                    const isSelected = selectedOpd?.id === opd.id;
                    return (
                      <div
                        key={opd.id}
                        onClick={() => setSelectedOpd(opd)}
                        className={`p-4 rounded-xl border-2 transition-all flex items-center justify-between gap-3 cursor-pointer ${isSelected
                          ? "bg-amber-50/70 border-[#991B1B] shadow-md ring-2 ring-[#991B1B]/20"
                          : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <span className="font-mono text-xs font-bold text-[#88131A] bg-red-100/60 px-2 py-0.5 rounded">
                            {opd.kd_skpd}
                          </span>
                          <div className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">
                            {opd.nm_skpd}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectAndNextOpd(opd);
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] hover:from-[#46090E] hover:to-[#7F1D1D] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                          title="Pilih OPD ini dan lanjut ke Tahap 2"
                        >
                          <span>Next</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* TAHAP 2: PILIH SUB UNIT KERJA                                   */}
      {/* ============================================================== */}
      {currentStep === 2 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 animate-in fade-in">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <GitBranch className="w-5 h-5 text-[#991B1B]" />
                <span>Tahap 2: Pilih Sub Unit Kerja</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                OPD Induk:{" "}
                <strong className="text-[#88131A]">
                  {selectedOpd?.kd_skpd} - {selectedOpd?.nm_skpd}
                </strong>
              </p>
            </div>
            {(isCrossOpd || opdList.length > 1) && (
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ganti OPD</span>
              </button>
            )}
          </div>

          <div className="space-y-4">
            {availableUnits.length > 0 && (
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchUnit}
                  onChange={(e) => setSearchUnit(e.target.value)}
                  placeholder="Cari Sub Unit (Puskesmas, Sekolah, Kelurahan, Lab, dll)..."
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#991B1B]/20 focus:border-[#991B1B]"
                />
              </div>
            )}

            {availableUnits.length === 0 ? (
              <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-red-100 text-[#991B1B] flex items-center justify-center mx-auto">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="max-w-md mx-auto">
                  <h3 className="text-sm font-bold text-slate-900">
                    OPD Tidak Memiliki Sub Unit Kerja
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Perangkat Daerah ini ({selectedOpd?.nm_skpd}) tidak memiliki Sub Unit. Seluruh pengesahan SP3B dikelola langsung oleh Unit Induk SKPD.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectAndNextUnit(null)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] text-white text-xs font-bold shadow-md hover:from-[#46090E] hover:to-[#7F1D1D] transition-all cursor-pointer"
                >
                  <span>Lanjut Menggunakan Unit Induk SKPD</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-1 gap-3 max-h-[460px] overflow-y-auto p-1">
                {/* Opsi Semua Unit */}
                <div
                  onClick={() => setSelectedUnit(null)}
                  className={`p-4 rounded-xl border-2 border-dashed transition-all flex items-center justify-between gap-3 cursor-pointer ${selectedUnit === null
                    ? "bg-amber-50/70 border-[#991B1B] shadow-md ring-2 ring-[#991B1B]/20"
                    : "bg-slate-50/60 border-slate-300 hover:border-slate-400"
                    }`}
                >
                  <div className="space-y-1 min-w-0">
                    <span className="font-mono text-xs font-bold text-white bg-[#5E0E14] px-2 py-0.5 rounded">
                      SEMUA UNIT
                    </span>
                    <div className="font-bold text-sm text-slate-900 leading-snug">
                      Seluruh Sub Unit Kerja ({availableUnits.length} Unit)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectAndNextUnit(null);
                    }}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] hover:from-[#46090E] hover:to-[#7F1D1D] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {filteredSubUnits.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Tidak ada Sub Unit yang sesuai dengan pencarian &quot;{searchUnit}&quot;.
                  </div>
                ) : (
                  filteredSubUnits.map((unit) => {
                    const isSelected = selectedUnit?.id === unit.id;
                    return (
                      <div
                        key={unit.id}
                        onClick={() => setSelectedUnit(unit)}
                        className={`p-4 rounded-xl border-2 transition-all flex items-center justify-between gap-3 cursor-pointer ${isSelected
                          ? "bg-amber-50/70 border-[#991B1B] shadow-md ring-2 ring-[#991B1B]/20"
                          : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                      >
                        <div className="space-y-1 min-w-0">
                          <span className="font-mono text-xs font-bold text-[#88131A] bg-red-100/60 px-2 py-0.5 rounded">
                            {unit.kd_unit}
                          </span>
                          <div className="font-bold text-sm text-slate-900 leading-snug line-clamp-2">
                            {unit.nm_unit}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectAndNextUnit(unit);
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] hover:from-[#46090E] hover:to-[#7F1D1D] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                          title="Pilih Sub Unit ini dan lanjut ke Tahap 3"
                        >
                          <span>Next</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAHAP 3: DAFTAR DOKUMEN SP3B                                   */}
      {/* ============================================================== */}
      {currentStep === 3 && selectedOpd && (
        <div className="space-y-4 animate-in fade-in">
          {/* Top Bar Summary & Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#88131A]" />
                  <span>Daftar Dokumen SP3B</span>
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Ganti Unit
                </button>
                <button
                  type="button"
                  onClick={handleCreateNew}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Buat SP3B Baru
                </button>
              </div>
            </div>

            {/* Statistik Ringkas (Sama persis gaya SPP) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-[11px] font-medium text-slate-500">
                  Total Dokumen SP3B
                </div>
                <div className="text-lg font-black text-slate-900 mt-1">
                  {summary.count}{" "}
                  <span className="text-xs font-semibold text-slate-400">
                    Berkas
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/60">
                <div className="text-[11px] font-medium text-emerald-800">
                  Total Pendapatan SP3B
                </div>
                <div className="text-lg font-black text-emerald-900 mt-1">
                  {formatRupiah(summary.totalPendapatan)}
                </div>
              </div>

              <div className="p-3.5 bg-red-50/40 rounded-xl border border-red-200/60">
                <div className="text-[11px] font-medium text-[#88131A]">
                  Total Belanja SP3B
                </div>
                <div className="text-lg font-black text-[#88131A] mt-1">
                  {formatRupiah(summary.totalBelanja)}
                </div>
              </div>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-slate-500">
                  Status:
                </span>
                {[
                  { key: "ALL", label: "Semua" },
                  { key: "0", label: "Belum SP2B (0)" },
                  { key: "1", label: "Sudah SP2B (1)" },
                ].map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setFilterStatus(st.key)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${filterStatus === st.key
                      ? "bg-[#5E0E14] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                  >
                    {st.label}
                  </button>
                ))}

                <span className="text-xs font-medium text-slate-500 ml-2">
                  Jenis:
                </span>
                {["ALL", ...JENIS_OPTIONS].map((j) => (
                  <button
                    key={j}
                    type="button"
                    onClick={() => setFilterJenis(j)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${filterJenis === j
                      ? "bg-[#88131A] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                  >
                    {j === "ALL" ? "Semua" : j}
                  </button>
                ))}
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nomor SP3B, unit, keterangan..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && fetchSp3bList()}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>
            </div>
          </div>

          {/* Tabel Dokumen SP3B */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {loadingList ? (
              <div className="py-20 text-center text-xs text-slate-400">
                Memuat data dokumen SP3B...
              </div>
            ) : filteredList.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">
                  Belum ada dokumen SP3B
                </div>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Silakan klik tombol &quot;Buat SP3B Baru&quot; di atas untuk membuat dokumen SP3B.
                </p>
                <button
                  type="button"
                  onClick={handleCreateNew}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#5E0E14] text-white rounded-lg text-xs font-bold hover:bg-[#46090E] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Mulai Buat Dokumen
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-4">Nomor SP3B</th>
                      <th className="py-3.5 px-4">Tanggal</th>
                      <th className="py-3.5 px-4">Unit / Jenis & Tahap</th>
                      <th className="py-3.5 px-4">Keterangan</th>
                      <th className="py-3.5 px-4 text-right">Pendapatan (Rp)</th>
                      <th className="py-3.5 px-4 text-right">Belanja (Rp)</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center w-28">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedList.map((item, index) => {
                      const noUrut = (safeCurrentPage - 1) * pageSize + index + 1;
                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 text-center font-mono text-slate-400 text-[11px]">
                            {noUrut}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 font-mono">
                              {item.no_sp3b}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1 text-slate-700">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>{item.tgl_sp3b}</span>
                            </div>
                            {item.bulan && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {BULAN_NAMES[item.bulan - 1] || `Bulan ${item.bulan}`}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                              {item.nm_unit || item.nm_skpd}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-[#88131A] border border-rose-200">
                                {item.jenis}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                                Tahap {item.tahap}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="line-clamp-2 text-slate-700">
                              {item.keterangan || "-"}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                            {formatRupiah(item.pendapatan)}
                            <div className="text-[10px] font-normal text-slate-400">
                              {item.pendapatanCount} rek
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-bold text-amber-700">
                            {formatRupiah(item.belanja)}
                            <div className="text-[10px] font-normal text-slate-400">
                              {item.belanjaCount} rek
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {item.status === "1" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                                <Lock className="w-3 h-3" />
                                Sudah SP2B
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 border border-amber-200">
                                Belum SP2B
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleEditItem(item)}
                                title={item.status === "1" ? "Lihat Detail" : "Edit SP3B"}
                                className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#5E0E14] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {item.status !== "1" && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  title="Hapus SP3B"
                                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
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
                  page={safeCurrentPage}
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
        </div>
      )}

      {/* ============================================================== */}
      {/* TAHAP 4: PENGISIAN FORMULIR SP3B (3 TABEL)                      */}
      {/* ============================================================== */}
      {currentStep === 4 && selectedOpd && (
        <form onSubmit={handleSaveForm} className="space-y-5 animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#88131A]" />
                <span>
                  {editingId
                    ? isLocked
                      ? "Detail Dokumen SP3B (Sudah SP2B)"
                      : "Ubah Dokumen SP3B"
                    : "Formulir Pembuatan Dokumen SP3B"}
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedOpd.kd_skpd} — {selectedOpd.nm_skpd}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {formHeader.status === "1" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
                  <Lock className="w-3.5 h-3.5" />
                  Status: 1 (Sudah SP2B)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                  Status: 0 (Belum SP2B)
                </span>
              )}
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Kembali ke Daftar SP3B
              </button>
            </div>
          </div>

          {loadingDetail ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#5E0E14] border-t-transparent" />
              <p className="mt-2 text-xs text-slate-500">Memuat detail SP3B...</p>
            </div>
          ) : (
            <>
              {/* TABEL 1: HEADER trhsp3b */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <FileText className="h-4 w-4 text-[#88131A]" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    1. Informasi SP3B
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Unit Kerja
                    </label>
                    <select
                      disabled={isLocked}
                      value={formHeader.unitKerjaId}
                      onChange={async (e) => {
                        const unit = availableUnits.find(
                          (u) => u.id === e.target.value
                        );
                        const kdUnit = unit?.kd_unit || "";
                        let nextNo = formHeader.no_sp3b;
                        if (!editingId) {
                          nextNo = await fetchNextNoSp3b(
                            formHeader.jenis,
                            kdUnit || selectedOpd.kd_skpd
                          );
                        }
                        setFormHeader((prev) => ({
                          ...prev,
                          unitKerjaId: unit?.id || "",
                          kd_unit: kdUnit,
                          nm_unit: unit?.nm_unit || "",
                          no_sp3b: nextNo,
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                    >
                      <option value="">-- Pilih Unit Kerja --</option>
                      {availableUnits.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.kd_unit} - {u.nm_unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Jenis SP3B <span className="text-rose-600">*</span>
                    </label>
                    <select
                      disabled={isLocked}
                      value={formHeader.jenis}
                      onChange={async (e) => {
                        const newJenis = e.target.value;
                        let nextNo = formHeader.no_sp3b;
                        if (!editingId) {
                          nextNo = await fetchNextNoSp3b(
                            newJenis,
                            formHeader.kd_unit || selectedOpd.kd_skpd
                          );
                        }
                        setFormHeader((prev) => ({
                          ...prev,
                          jenis: newJenis,
                          no_sp3b: nextNo,
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                    >
                      {JENIS_OPTIONS.map((j) => (
                        <option key={j} value={j}>
                          {j}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Tahap <span className="text-rose-600">*</span>
                    </label>
                    <select
                      disabled={isLocked}
                      value={formHeader.tahap}
                      onChange={(e) =>
                        setFormHeader((prev) => ({
                          ...prev,
                          tahap: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                    >
                      {TAHAP_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          Tahap {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Nomor SP3B <span className="text-rose-600">*</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        disabled={isLocked}
                        value={formHeader.no_sp3b}
                        onChange={(e) =>
                          setFormHeader((prev) => ({
                            ...prev,
                            no_sp3b: e.target.value,
                          }))
                        }
                        placeholder="900/00001/KD_UNIT/SP3B/JKN/2026"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs font-bold text-slate-900 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                      />
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={async () => {
                            const no = await fetchNextNoSp3b(
                              formHeader.jenis,
                              formHeader.kd_unit || selectedOpd.kd_skpd
                            );
                            setFormHeader((prev) => ({ ...prev, no_sp3b: no }));
                          }}
                          title="Generate ulang nomor otomatis"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Tanggal SP3B <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      disabled={isLocked}
                      value={formHeader.tgl_sp3b}
                      onChange={(e) => {
                        const val = e.target.value;
                        const m = val ? new Date(val).getMonth() + 1 : formHeader.bulan;
                        setFormHeader((prev) => ({
                          ...prev,
                          tgl_sp3b: val,
                          bulan: m,
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Bulan
                    </label>
                    <select
                      disabled={isLocked}
                      value={formHeader.bulan}
                      onChange={(e) =>
                        setFormHeader((prev) => ({
                          ...prev,
                          bulan: parseInt(e.target.value, 10),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                    >
                      {BULAN_NAMES.map((name, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          {idx + 1} - {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Keterangan / Uraian SP3B
                    </label>
                    <textarea
                      rows={3}
                      disabled={isLocked}
                      value={formHeader.keterangan}
                      onChange={(e) =>
                        setFormHeader((prev) => ({
                          ...prev,
                          keterangan: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Pengesahan Pendapatan dan Belanja Dana JKN Tahap 1"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* TABEL 2: RINCIAN PENDAPATAN (trdsp3b_pendapatan - dari ms_rek6) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
                <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-emerald-600" />
                      2. Rincian Pendapatan
                    </h3>
                  </div>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={handleOpenPendapatanModal}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Rekening Pendapatan</span>
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5 w-10">No</th>
                        <th className="px-3 py-2.5">Kode & Nama Rekening</th>
                        <th className="px-3 py-2.5 text-right w-48">Nilai (Rp)</th>
                        {!isLocked && <th className="px-3 py-2.5 text-center w-16">Hapus</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pendapatanRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={isLocked ? 4 : 5}
                            className="py-6 text-center text-xs text-slate-400"
                          >
                            Belum ada rincian pendapatan. Klik &quot;Tambah Rekening Pendapatan&quot;.
                          </td>
                        </tr>
                      ) : (
                        pendapatanRows.map((row, idx) => (
                          <tr key={`${row.kd_rek6}-${idx}`}>
                            <td className="px-3 py-2.5">{idx + 1}</td>
                            <td className="px-3 py-2.5">
                              <span className="font-mono font-bold text-slate-800">
                                {row.kd_rek6}
                              </span>
                              <div className="text-[11px] text-slate-500">
                                {row.nm_rek6}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                disabled={isLocked}
                                value={row.nilai}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setPendapatanRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, nilai: val } : item
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-right font-mono text-xs font-bold text-emerald-700 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                              />
                            </td>
                            {!isLocked && (
                              <td className="px-3 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendapatanRows((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-emerald-50/50 font-bold">
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-2.5 text-right text-xs text-slate-700"
                        >
                          Total Pendapatan:
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs text-emerald-800">
                          {formatRupiah(totalPendapatanForm)}
                        </td>
                        {!isLocked && <td />}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* TABEL 3: RINCIAN BELANJA (trdsp3b_belanja - dari trdrka) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
                <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <Coins className="h-4 w-4 text-amber-600" />
                      3. Rincian Belanja
                    </h3>
                  </div>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={handleOpenBelanjaModal}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah Rekening Belanja</span>
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2.5 w-10">No</th>
                        <th className="px-3 py-2.5">Sub Kegiatan (trdrka)</th>
                        <th className="px-3 py-2.5">Kode & Nama Rekening</th>
                        <th className="px-3 py-2.5 text-right w-48">Nilai (Rp)</th>
                        {!isLocked && <th className="px-3 py-2.5 text-center w-16">Hapus</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {belanjaRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={isLocked ? 4 : 5}
                            className="py-6 text-center text-xs text-slate-400"
                          >
                            Belum ada rincian belanja. Klik &quot;Tambah Rekening Belanja&quot;.
                          </td>
                        </tr>
                      ) : (
                        belanjaRows.map((row, idx) => (
                          <tr key={`${row.kd_sub_kegiatan}-${row.kd_rek6}-${idx}`}>
                            <td className="px-3 py-2.5">{idx + 1}</td>
                            <td className="px-3 py-2.5">
                              <span className="font-mono text-[11px] font-semibold text-slate-700">
                                {row.kd_sub_kegiatan}
                              </span>
                              <div className="text-[11px] text-slate-500">
                                {row.nm_sub_kegiatan}
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="font-mono font-bold text-slate-800">
                                {row.kd_rek6}
                              </span>
                              <div className="text-[11px] text-slate-500">
                                {row.nm_rek6}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                disabled={isLocked}
                                value={row.nilai}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  setBelanjaRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, nilai: val } : item
                                    )
                                  );
                                }}
                                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-right font-mono text-xs font-bold text-amber-700 focus:border-[#5E0E14] focus:outline-none disabled:bg-slate-100"
                              />
                            </td>
                            {!isLocked && (
                              <td className="px-3 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBelanjaRows((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="rounded-lg p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot className="border-t border-slate-200 bg-amber-50/50 font-bold">
                      <tr>
                        <td
                          colSpan={3}
                          className="px-3 py-2.5 text-right text-xs text-slate-700"
                        >
                          Total Belanja:
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs text-amber-800">
                          {formatRupiah(totalBelanjaForm)}
                        </td>
                        {!isLocked && <td />}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Action Footer */}
              <div className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                {!isLocked && (
                  <button
                    type="submit"
                    disabled={savingForm}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#5E0E14] px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#46090E] disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{savingForm ? "Menyimpan..." : "Simpan SP3B"}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </form>
      )}

      {/* MODAL PILIH REKENING PENDAPATAN (ms_rek6) */}
      {showPendapatanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Pilih Rekening Pendapatan
                </h3>
                <p className="text-[11px] text-slate-500">
                  Menampilkan rekening pendapatan (kode 4.x) dari Master Rekening.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPendapatanModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={pendSearch}
                  onChange={(e) => setPendSearch(e.target.value)}
                  placeholder="Cari kode atau nama rekening pendapatan..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-[#5E0E14] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loadingPendRef ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Memuat rekening pendapatan...
                </div>
              ) : filteredPendRef.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Rekening pendapatan tidak ditemukan.
                </div>
              ) : (
                filteredPendRef.map((rek) => {
                  const already = pendapatanRows.some(
                    (r) => r.kd_rek6 === rek.kd_rek6
                  );
                  return (
                    <div
                      key={rek.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:border-emerald-400"
                    >
                      <div>
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {rek.kd_rek6}
                        </div>
                        <div className="text-xs text-slate-600">{rek.nm_rek6}</div>
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => {
                          setPendapatanRows((prev) => [
                            ...prev,
                            {
                              kd_sub_kegiatan: "",
                              nm_sub_kegiatan: "",
                              kd_rek6: rek.kd_rek6,
                              nm_rek6: rek.nm_rek6,
                              nilai: 0,
                            },
                          ]);
                          setShowPendapatanModal(false);
                        }}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                      >
                        {already ? "Sudah Dipilih" : "Pilih"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL PILIH REKENING BELANJA (trdrka) */}
      {showBelanjaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Pilih Rekening Belanja dari Anggaran (trdrka)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Menampilkan sub kegiatan & rekening belanja (5.x) dari RKA/DPA {selectedOpd?.kd_skpd}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBelanjaModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={belSearch}
                  onChange={(e) => setBelSearch(e.target.value)}
                  placeholder="Cari sub kegiatan atau kode/nama rekening belanja..."
                  className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-[#5E0E14] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loadingBelRef ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Memuat anggaran belanja (trdrka)...
                </div>
              ) : filteredBelRef.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  Data anggaran belanja tidak ditemukan.
                </div>
              ) : (
                filteredBelRef.map((item, idx) => {
                  const already = belanjaRows.some(
                    (b) =>
                      b.kd_sub_kegiatan === item.kd_sub_kegiatan &&
                      b.kd_rek6 === item.kd_rek6
                  );
                  return (
                    <div
                      key={`${item.kd_sub_kegiatan}-${item.kd_rek6}-${idx}`}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:border-amber-400 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-0.5">
                        <div className="text-[11px] font-semibold text-slate-500">
                          <span className="font-mono">{item.kd_sub_kegiatan}</span> —{" "}
                          {item.nm_sub_kegiatan}
                        </div>
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {item.kd_rek6} — {item.nm_rek6}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Pagu: <strong>{formatRupiah(item.pagu)}</strong> • Sisa:{" "}
                          <strong className="text-emerald-700">
                            {formatRupiah(item.sisaPagu)}
                          </strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => {
                          setBelanjaRows((prev) => [
                            ...prev,
                            {
                              kd_sub_kegiatan: item.kd_sub_kegiatan,
                              nm_sub_kegiatan: item.nm_sub_kegiatan,
                              kd_rek6: item.kd_rek6,
                              nm_rek6: item.nm_rek6,
                              nilai: 0,
                              pagu: item.pagu,
                              sisaPagu: item.sisaPagu,
                            },
                          ]);
                          setShowBelanjaModal(false);
                        }}
                        className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                      >
                        {already ? "Sudah Dipilih" : "Pilih"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Hapus Dokumen SP3B"
        description={`Apakah Anda yakin ingin menghapus dokumen ${deleteTarget?.no_sp3b}?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
