"use client";

import React, { useState, useEffect, useMemo } from "react";
import * as XLSX from "xlsx";
import PaginationBar from "@/components/ui/PaginationBar";
import {
  Plus,
  Search,
  Filter,
  RefreshCw,
  Printer,
  Trash2,
  Edit,
  Eye,
  Calendar,
  Building2,
  DollarSign,
  FileText,
  X,
  AlertCircle,
  CheckCircle2,
  Receipt,
  Download,
  ArrowDownLeft,
  RotateCcw,
  FileSpreadsheet,
  Landmark,
  BookOpen,
} from "lucide-react";

interface OpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
}

interface RekeningItem {
  kd_rek6: string;
  nm_rek6: string;
}

interface BankKasdaItem {
  nama: string;
  rekening: string;
  cabang: string;
}

interface SumberDanaItem {
  kode: string;
  nama: string;
}

interface RincianRekeningInput {
  id?: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
  keterangan?: string;
}

interface PenerimaanItem {
  id: string;
  tahunAnggaran: number;
  no_bukti: string;
  tgl_bukti: string;
  no_sts: string | null;
  tgl_sts: string | null;
  kd_skpd: string;
  nm_skpd: string;
  opdId: string;
  uraian: string;
  sumber_dana: string | null;
  nama_penyetor: string | null;
  alamat_penyetor: string | null;
  jns_transaksi?: string | null;
  nama_bank?: string | null;
  rek_bank?: string | null;
  nilai: number;
  status: string;
  posting?: number;
  keterangan: string | null;
  rincianRekening?: Array<{
    id: string;
    kd_rek6: string;
    nm_rek6: string;
    nilai: number;
    keterangan?: string | null;
  }>;
}

export default function PenerimaanView() {
  const [dataList, setDataList] = useState<PenerimaanItem[]>([]);
  const [summary, setSummary] = useState({ totalNilai: 0, totalTransaksi: 0 });
  const [loading, setLoading] = useState(true);

  // Filter state & Pagination
  const [search, setSearch] = useState("");
  const [filterOpd, setFilterOpd] = useState("ALL");
  const [filterPosting, setFilterPosting] = useState("ALL");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [tahunAnggaran, setTahunAnggaran] = useState<number>(2026);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Referensi
  const [opdList, setOpdList] = useState<OpdItem[]>([]);
  const [rekeningList, setRekeningList] = useState<RekeningItem[]>([]);
  const [bankList, setBankList] = useState<BankKasdaItem[]>([]);
  const [sumberDanaList, setSumberDanaList] = useState<SumberDanaItem[]>([]);

  // Modal Form
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"CREATE" | "EDIT" | "VIEW">("CREATE");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Posting Jurnal Checklist State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [postingLoading, setPostingLoading] = useState(false);
  const [postingNotice, setPostingNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    id: "",
    no_bukti: "",
    tgl_bukti: new Date().toISOString().split("T")[0],
    no_sts: "",
    tgl_sts: new Date().toISOString().split("T")[0],
    opdId: "",
    sumber_dana: "PAD",
    nama_penyetor: "",
    alamat_penyetor: "",
    nama_bank: "PT. Bank Sumut",
    rek_bank: "100.01.04.00001-9",
    uraian: "",
    keterangan: "",
    rincian: [] as RincianRekeningInput[],
  });

  // Modal Detail Jurnal
  const [jurnalModalItem, setJurnalModalItem] = useState<PenerimaanItem | null>(null);
  const [jurnalLoading, setJurnalLoading] = useState(false);
  const [jurnalError, setJurnalError] = useState<string | null>(null);
  const [jurnalData, setJurnalData] = useState<{
    noVoucher: string;
    jurnal: any | null;
  } | null>(null);

  const handleOpenJurnalDetail = async (item: PenerimaanItem) => {
    setJurnalModalItem(item);
    setJurnalLoading(true);
    setJurnalError(null);
    setJurnalData(null);
    try {
      const res = await fetch(
        `/api/penatausahaan/bud/penerimaan?action=jurnal-detail&id=${encodeURIComponent(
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

  // Load Referensi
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
          setRekeningList(json.data.rekeningPendapatan || []);
          setBankList(json.data.bankKasda || []);
          setSumberDanaList(json.data.sumberDanaList || []);
        }
        const scopeJson = await scopeRes.json();
        if (scopeJson.success && scopeJson.data?.session?.tahunAnggaran) {
          setTahunAnggaran(scopeJson.data.session.tahunAnggaran);
        }
      } catch (e) {
        console.error("Gagal memuat referensi:", e);
      }
    }
    loadRef();
  }, []);

  // Load Data
  const fetchData = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (filterOpd !== "ALL") q.set("opdId", filterOpd);
      if (filterPosting !== "ALL") q.set("status_posting", filterPosting);
      if (startDate) q.set("startDate", startDate);
      if (endDate) q.set("endDate", endDate);
      if (search) q.set("q", search);

      const res = await fetch(`/api/penatausahaan/bud/penerimaan?${q.toString()}`);
      const json = await res.json();
      if (json.success) {
        setDataList(json.data || []);
        setSummary(json.summary || { totalNilai: 0, totalTransaksi: 0 });
        setSelectedIds([]);
      }
    } catch (e) {
      console.error("Gagal memuat data penerimaan:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchData();
  }, [filterOpd, filterPosting, startDate, endDate]);

  const totalPages = Math.ceil(dataList.length / pageSize) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return dataList.slice(start, start + pageSize);
  }, [dataList, currentPage, pageSize]);

  const selectedUnpostedCount = useMemo(() => {
    const set = new Set(selectedIds);
    return dataList.filter((d) => set.has(d.id) && (Number(d.posting) || 0) !== 1).length;
  }, [dataList, selectedIds]);

  const selectedPostedCount = useMemo(() => {
    const set = new Set(selectedIds);
    return dataList.filter((d) => set.has(d.id) && Number(d.posting) === 1).length;
  }, [dataList, selectedIds]);

  const allPageSelected =
    paginatedList.length > 0 &&
    paginatedList.every((item) => selectedIds.includes(item.id));

  const toggleSelectAllPage = (checked: boolean) => {
    if (checked) {
      const pageIds = paginatedList.map((item) => item.id);
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageSet = new Set(paginatedList.map((item) => item.id));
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
      const res = await fetch("/api/penatausahaan/bud/penerimaan", {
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
        message: json.message || "Berhasil memproses jurnal penerimaan daerah",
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

  const handleExportExcel = () => {
    const rowsData: (string | number)[][] = [
      ["PENERIMAAN KAS DAERAH (BUD)"],
      [`TAHUN ANGGARAN ${tahunAnggaran}`],
      [],
      [
        "NO",
        "NO. KAS / BUKTI",
        "TGL BUKTI",
        "NO. STS",
        "TGL STS",
        "SKPD",
        "PENYETOR",
        "URAIAN",
        "SUMBER DANA",
        "NILAI (Rp)",
      ],
      ...dataList.map((item, idx) => [
        idx + 1,
        item.no_bukti,
        item.tgl_bukti ? new Date(item.tgl_bukti).toLocaleDateString("id-ID") : "-",
        item.no_sts || "-",
        item.tgl_sts ? new Date(item.tgl_sts).toLocaleDateString("id-ID") : "-",
        item.nm_skpd,
        item.nama_penyetor || "-",
        item.uraian,
        item.sumber_dana || "PAD",
        item.nilai,
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(rowsData);
    ws["!cols"] = [
      { wch: 6 },
      { wch: 24 },
      { wch: 13 },
      { wch: 24 },
      { wch: 13 },
      { wch: 30 },
      { wch: 24 },
      { wch: 38 },
      { wch: 16 },
      { wch: 18 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Penerimaan BUD");
    XLSX.writeFile(wb, `Penerimaan_Kas_BUD_TA_${tahunAnggaran}.xlsx`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleOpenCreate = () => {
    setModalMode("CREATE");
    setFormError(null);
    setFormData({
      id: "",
      no_bukti: "",
      tgl_bukti: new Date().toISOString().split("T")[0],
      no_sts: "",
      tgl_sts: new Date().toISOString().split("T")[0],
      opdId: opdList.length > 0 ? opdList[0].id : "",
      sumber_dana: "PAD",
      nama_penyetor: "",
      alamat_penyetor: "",
      nama_bank: bankList[0]?.nama || "PT. Bank Sumut",
      rek_bank: bankList[0]?.rekening || "100.01.04.00001-9",
      uraian: "",
      keterangan: "",
      rincian: [
        {
          kd_rek6: rekeningList[0]?.kd_rek6 || "4.1.01.01.0001",
          nm_rek6: rekeningList[0]?.nm_rek6 || "Pajak Daerah",
          nilai: 0,
          keterangan: "",
        },
      ],
    });
    setShowModal(true);
  };

  const handleOpenEdit = (item: PenerimaanItem, mode: "EDIT" | "VIEW" = "EDIT") => {
    setModalMode(mode);
    setFormError(null);
    setFormData({
      id: item.id,
      no_bukti: item.no_bukti,
      tgl_bukti: item.tgl_bukti ? new Date(item.tgl_bukti).toISOString().split("T")[0] : "",
      no_sts: item.no_sts || "",
      tgl_sts: item.tgl_sts ? new Date(item.tgl_sts).toISOString().split("T")[0] : "",
      opdId: item.opdId,
      sumber_dana: item.sumber_dana || "PAD",
      nama_penyetor: item.nama_penyetor || "",
      alamat_penyetor: item.alamat_penyetor || "",
      nama_bank: item.nama_bank || bankList[0]?.nama || "",
      rek_bank: item.rek_bank || bankList[0]?.rekening || "",
      uraian: item.uraian,
      keterangan: item.keterangan || "",
      rincian: (item.rincianRekening || []).map((r) => ({
        id: r.id,
        kd_rek6: r.kd_rek6,
        nm_rek6: r.nm_rek6,
        nilai: Number(r.nilai) || 0,
        keterangan: r.keterangan || "",
      })),
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string, no_bukti: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus transaksi penerimaan ${no_bukti}?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/penatausahaan/bud/penerimaan?id=${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        fetchData();
      } else {
        alert(json.error || "Gagal menghapus data");
      }
    } catch (e) {
      alert("Terjadi kesalahan koneksi");
    }
  };

  const handleAddRincian = () => {
    const firstRek = rekeningList[0] || {
      kd_rek6: "4.1.01.01.0001",
      nm_rek6: "Pajak Daerah",
    };
    setFormData((prev) => ({
      ...prev,
      rincian: [
        ...prev.rincian,
        {
          kd_rek6: firstRek.kd_rek6,
          nm_rek6: firstRek.nm_rek6,
          nilai: 0,
          keterangan: "",
        },
      ],
    }));
  };

  const handleRemoveRincian = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      rincian: prev.rincian.filter((_, i) => i !== index),
    }));
  };

  const handleUpdateRincian = (
    index: number,
    field: keyof RincianRekeningInput,
    value: any
  ) => {
    setFormData((prev) => {
      const updated = [...prev.rincian];
      if (field === "kd_rek6") {
        const found = rekeningList.find((r) => r.kd_rek6 === value);
        updated[index] = {
          ...updated[index],
          kd_rek6: value,
          nm_rek6: found ? found.nm_rek6 : updated[index].nm_rek6,
        };
      } else {
        updated[index] = {
          ...updated[index],
          [field]: value,
        };
      }
      return { ...prev, rincian: updated };
    });
  };

  const totalNilaiForm = useMemo(() => {
    return formData.rincian.reduce(
      (sum, r) => sum + (Number(r.nilai) || 0),
      0
    );
  }, [formData.rincian]);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.opdId) {
      setFormError("Pilih OPD penerima terlebih dahulu.");
      return;
    }
    if (!formData.uraian.trim()) {
      setFormError("Uraian penerimaan wajib diisi.");
      return;
    }
    if (formData.rincian.length === 0) {
      setFormError("Minimal harus ada 1 baris rekening penerimaan.");
      return;
    }

    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch("/api/penatausahaan/bud/penerimaan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          nilai: totalNilaiForm,
          rincianRekening: formData.rincian,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setShowModal(false);
        fetchData();
      } else {
        setFormError(json.error || "Gagal menyimpan penerimaan.");
      }
    } catch (e: any) {
      setFormError("Terjadi kesalahan jaringan.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val || 0);
  };

  const formatAngka = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(val || 0);
  };

  return (
    <div className="space-y-5">
      {/* Header Utama Modern */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-700 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  Penerimaan Kas Daerah (BUD)
                </h1>
                <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  TA {tahunAnggaran}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Pencatatan Surat Tanda Setoran (STS) dan penerimaan kas masuk Rekening Kas Umum Daerah (RKUD)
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
              onClick={fetchData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Segarkan</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 KPI Summary Cards Modern */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50/70 to-white rounded-2xl border border-emerald-200/90 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-emerald-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Total Penerimaan Kas Daerah
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-emerald-800 mt-2.5 font-mono tabular-nums tracking-tight">
            {formatRupiah(summary.totalNilai)}
          </div>
          <span className="text-[11px] text-emerald-700 font-medium mt-1 inline-block">
            Akumulasi Kas Masuk Terpilih
          </span>
        </div>

        <div className="relative overflow-hidden bg-white rounded-2xl border border-rose-200/80 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#88131A]" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#88131A]">
              Jumlah Transaksi Penerimaan
            </span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#88131A] flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2.5 tabular-nums">
            {summary.totalTransaksi} <span className="text-sm font-bold text-slate-500">Dokumen</span>
          </div>
          <span className="text-[11px] text-slate-500 mt-1 inline-block">
            Buku Kas Masuk / STS Daerah
          </span>
        </div>

        <div className="relative overflow-hidden bg-white rounded-2xl border border-blue-200/80 p-5 shadow-xs hover:shadow-sm transition-shadow">
          <div className="absolute inset-x-0 top-0 h-1 bg-blue-600" />
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
              Rekening Kas Umum Daerah
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Landmark className="w-4 h-4" />
            </div>
          </div>
          <div className="text-sm font-bold text-slate-900 mt-2.5">
            PT. Bank Sumut Cabang Sipirok
          </div>
          <div className="text-xs font-mono font-bold text-emerald-700 mt-1">
            No. Rek: 100.01.04.00001-9
          </div>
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
                placeholder="No Kas / No STS / OPD / Uraian..."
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
                Dari Tanggal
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
                Sampai Tanggal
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

      {/* Tabel Data Penerimaan */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200/80 bg-slate-50/60 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Daftar Penerimaan Kas Daerah (Buku Kas Masuk / STS)
            </h3>
            <p className="text-[11px] text-slate-500">
              Menampilkan {dataList.length} dokumen penerimaan kas daerah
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
                    title="Pilih semua pada halaman ini"
                  />
                </th>
                <th className="px-3.5 py-3 text-center w-12">No</th>
                <th className="px-3.5 py-3 min-w-[160px]">No. Kas / Tanggal</th>
                <th className="px-3.5 py-3 min-w-[160px]">No. STS / Bukti</th>
                <th className="px-3.5 py-3 min-w-[180px]">SKPD / Penyetor</th>
                <th className="px-3.5 py-3 min-w-[220px]">Uraian Penerimaan</th>
                <th className="px-3.5 py-3 w-28">Rekening</th>
                <th className="px-3.5 py-3 text-right whitespace-nowrap">Nilai Penerimaan (Rp)</th>
                <th className="px-3.5 py-3 text-center w-32">Status Posting</th>
                <th className="px-3.5 py-3 text-center w-28">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-xs italic text-slate-400">
                    Memuat data penerimaan daerah...
                  </td>
                </tr>
              ) : paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-xs italic text-slate-400">
                    Tidak ada data penerimaan kas daerah yang ditemukan.
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, idx) => {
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
                        onChange={() => toggleSelectItem(item.id)}
                        className="w-3.5 h-3.5 accent-indigo-700 cursor-pointer"
                      />
                    </td>
                    <td className="px-3.5 py-3 text-center font-medium text-slate-400 tabular-nums">
                      {(currentPage - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-mono font-bold text-slate-900">{item.no_bukti}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {item.tgl_bukti ? new Date(item.tgl_bukti).toLocaleDateString("id-ID") : "-"}
                      </div>
                    </td>
                    <td className="px-3.5 py-3">
                      {item.no_sts ? (
                        <>
                          <div className="font-mono font-semibold text-slate-800">
                            {item.no_sts}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {item.tgl_sts
                              ? new Date(item.tgl_sts).toLocaleDateString("id-ID")
                              : "-"}
                          </div>
                        </>
                      ) : (
                        <span className="italic text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3">
                      <div className="font-semibold text-slate-800">{item.nm_skpd}</div>
                      {item.nama_penyetor && (
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Penyetor: {item.nama_penyetor}
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3 max-w-xs leading-snug text-slate-700">
                      {item.uraian}
                    </td>
                    <td className="px-3.5 py-3">
                      {item.rincianRekening?.map((item) => item.kd_rek6 + "-" + item.nm_rek6).join(", ") || "PAD"}
                    </td>
                    <td className="px-3.5 py-3 text-right font-mono font-bold text-emerald-700 whitespace-nowrap tabular-nums">
                      {formatAngka(item.nilai)}
                    </td>
                    <td className="px-3.5 py-3 text-center">
                      {isPosted ? (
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
                      <div className="inline-flex items-center justify-center gap-1">
                        <button
                          onClick={() => handleOpenEdit(item, "VIEW")}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          title="Lihat Rincian"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenJurnalDetail(item)}
                          className="p-1.5 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                          title="Lihat Detail Jurnal"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
            {dataList.length > 0 && (
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td colSpan={7} className="px-4 py-3 text-right uppercase text-[11px] tracking-wider">
                    Total Nilai Penerimaan
                  </td>
                  <td className="px-3.5 py-3 text-right text-emerald-700 font-mono text-sm whitespace-nowrap tabular-nums">
                    {formatAngka(summary.totalNilai)}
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

      {/* Modal Form Tambah/Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 my-8">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {modalMode === "CREATE"
                    ? "Input Penerimaan Kas Daerah Baru"
                    : modalMode === "EDIT"
                      ? "Ubah Data Penerimaan Kas Daerah"
                      : "Detail Dokumen Penerimaan Kas Daerah"}
                </h3>
                <p className="text-xs text-slate-500">
                  Pencatatan kas masuk Bendahara Umum Daerah
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="p-6 space-y-6">
              {/* Header Information */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Nomor Kas Masuk (No Kas)
                  </label>
                  <input
                    type="text"
                    disabled={modalMode === "VIEW"}
                    value={formData.no_bukti}
                    onChange={(e) => setFormData((p) => ({ ...p, no_bukti: e.target.value }))}
                    placeholder="Otomatis Running ([URUT]/BUD/KAS-IN/2026)"
                    className="mt-1 w-full px-3 py-2 text-xs font-mono font-bold border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Tanggal Kas Masuk <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    disabled={modalMode === "VIEW"}
                    value={formData.tgl_bukti}
                    onChange={(e) => setFormData((p) => ({ ...p, tgl_bukti: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    SKPD / OPD Penerima <span className="text-rose-500">*</span>
                  </label>
                  <select
                    disabled={modalMode === "VIEW"}
                    value={formData.opdId}
                    onChange={(e) => setFormData((p) => ({ ...p, opdId: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  >
                    <option value="">-- Pilih OPD --</option>
                    {opdList.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.kd_skpd} - {o.nm_skpd}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Nomor Bukti Setor / STS
                  </label>
                  <input
                    type="text"
                    disabled={modalMode === "VIEW"}
                    value={formData.no_sts}
                    onChange={(e) => setFormData((p) => ({ ...p, no_sts: e.target.value }))}
                    placeholder="Contoh: 900/01/STS/2026"
                    className="mt-1 w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Tanggal Bukti STS
                  </label>
                  <input
                    type="date"
                    disabled={modalMode === "VIEW"}
                    value={formData.tgl_sts}
                    onChange={(e) => setFormData((p) => ({ ...p, tgl_sts: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Sumber Dana Penerimaan
                  </label>
                  <select
                    disabled={modalMode === "VIEW"}
                    value={formData.sumber_dana}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, sumber_dana: e.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  >
                    {sumberDanaList.map((s) => (
                      <option key={s.kode} value={s.kode}>
                        {s.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Bank & Rekening Penampung Kasda */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Nama Penyetor / Wajib Pajak / Retribusi
                  </label>
                  <input
                    type="text"
                    disabled={modalMode === "VIEW"}
                    value={formData.nama_penyetor}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, nama_penyetor: e.target.value }))
                    }
                    placeholder="Contoh: Bendahara Penerimaan Bapenda / Wajib Retribusi"
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Bank Tujuan Rekening Kas Daerah (RKUD)
                  </label>
                  <select
                    disabled={modalMode === "VIEW"}
                    value={formData.nama_bank}
                    onChange={(e) => {
                      const sel = bankList.find((b) => b.nama === e.target.value);
                      setFormData((p) => ({
                        ...p,
                        nama_bank: e.target.value,
                        rek_bank: sel ? sel.rekening : p.rek_bank,
                      }));
                    }}
                    className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                  >
                    {bankList.map((b) => (
                      <option key={b.rekening} value={b.nama}>
                        {b.nama} ({b.rekening})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Uraian Keperluan */}
              <div>
                <label className="block text-xs font-bold text-slate-700">
                  Uraian Penerimaan Kas Daerah <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  disabled={modalMode === "VIEW"}
                  value={formData.uraian}
                  onChange={(e) => setFormData((p) => ({ ...p, uraian: e.target.value }))}
                  placeholder="Contoh: Penyetoran Pendapatan Pajak Daerah Periode Triwulan I..."
                  className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#5E0E14] disabled:bg-slate-100"
                />
              </div>

              {/* Rincian Rekening Pendapatan (trdkasin) */}
              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Rincian Rekening Penerimaan (trdkasin)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Rincian rekening pendapatan / pembiayaan daerah yang disetorkan
                    </p>
                  </div>
                  {modalMode !== "VIEW" && (
                    <button
                      type="button"
                      onClick={handleAddRincian}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-300 bg-teal-50 text-teal-800 text-xs font-bold hover:bg-teal-100 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Rekening</span>
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2 text-center">No</th>
                        <th className="px-3 py-2">Rekening Pendapatan</th>
                        <th className="px-3 py-2">Keterangan</th>
                        <th className="px-3 py-2 text-right">Nilai Penerimaan (Rp)</th>
                        {modalMode !== "VIEW" && (
                          <th className="px-3 py-2 text-center">Aksi</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {formData.rincian.map((r, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 text-center text-slate-400 font-medium">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2 min-w-[280px]">
                            {modalMode !== "VIEW" ? (
                              <select
                                value={r.kd_rek6}
                                onChange={(e) =>
                                  handleUpdateRincian(idx, "kd_rek6", e.target.value)
                                }
                                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none"
                              >
                                {rekeningList.map((rek) => (
                                  <option key={rek.kd_rek6} value={rek.kd_rek6}>
                                    {rek.kd_rek6} - {rek.nm_rek6}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <div>
                                <span className="font-mono font-bold text-slate-900">
                                  {r.kd_rek6}
                                </span>{" "}
                                - {r.nm_rek6}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            {modalMode !== "VIEW" ? (
                              <input
                                type="text"
                                value={r.keterangan || ""}
                                onChange={(e) =>
                                  handleUpdateRincian(idx, "keterangan", e.target.value)
                                }
                                placeholder="Uraian (opsional)"
                                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none"
                              />
                            ) : (
                              <span>{r.keterangan || "-"}</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {modalMode !== "VIEW" ? (
                              <input
                                type="number"
                                min="0"
                                value={r.nilai || ""}
                                onChange={(e) =>
                                  handleUpdateRincian(
                                    idx,
                                    "nilai",
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                placeholder="0"
                                className="w-36 px-2 py-1.5 text-right font-mono font-bold text-xs border border-slate-200 rounded-lg focus:outline-none"
                              />
                            ) : (
                              <span className="font-mono font-bold text-teal-700">
                                {formatRupiah(r.nilai)}
                              </span>
                            )}
                          </td>
                          {modalMode !== "VIEW" && (
                            <td className="px-3 py-2 text-center">
                              {formData.rincian.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRincian(idx)}
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-slate-50 border-t border-slate-200 font-bold">
                      <tr>
                        <td colSpan={3} className="px-3 py-2 text-right text-slate-700">
                          Total Nilai Penerimaan:
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-sm text-teal-700">
                          {formatRupiah(totalNilaiForm)}
                        </td>
                        {modalMode !== "VIEW" && <td />}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {modalMode === "VIEW" ? "Tutup" : "Batal"}
                </button>
                {modalMode !== "VIEW" && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#88131A] text-white text-xs font-bold shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{submitting ? "Menyimpan..." : "Simpan Dokumen"}</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Detail Jurnal Penerimaan */}
      {jurnalModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5E0E14] to-[#88131A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5" />
                <div>
                  <h3 className="text-sm font-bold">
                    Detail Jurnal Penerimaan Daerah
                  </h3>
                  <p className="text-[11px] text-white/80">
                    {jurnalModalItem.no_sts || jurnalModalItem.no_bukti} •{" "}
                    {jurnalModalItem.nm_skpd}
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
                    Penerimaan ini belum diposting ke jurnal (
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
                        Keterangan / Uraian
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

