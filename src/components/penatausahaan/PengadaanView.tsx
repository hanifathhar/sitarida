"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  PackageCheck,
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Printer,
  AlertCircle,
  Building2,
  GitBranch,
  FileText,
  ArrowLeft,
  ArrowRight,
  Save,
  Package,
  Calendar,
  Clock,
  CheckCircle2,
  X,
  UserCheck,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";

type JenisPengadaan = "PERSEDIAAN" | "MODAL";
type PejabatType = "PEJABAT PEMBUAT KOMITMEN" | "PEJABAT PENGADAAN";

interface OpdOption {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
}

interface UnitOption {
  id: string;
  opdId: string;
  kd_unit: string;
  nm_unit: string;
}

interface PejabatUserOption {
  id: string;
  nama: string;
  nip: string;
  jabatan: string;
  roleNama: string;
}

interface PenerimaOption {
  id: string;
  nm_penerima: string;
  bank_penerima: string;
  rek_penerima: string;
  npwp: string | null;
}

interface NotaOption {
  id: string;
  no_pemesanan: string;
  tgl_pemesanan: string;
  tujuan: PejabatType;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  keterangan: string | null;
  total_nilai: number;
  isOrdered: boolean;
}

interface PengadaanDetailLine {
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

interface PengadaanRow {
  id: string;
  tahunAnggaran: number;
  no_bukti: string;
  tgl_bukti: string;
  no_pemesanan: string | null;
  tgl_pemesanan: string | null;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit: string | null;
  nm_unit: string | null;
  keterangan: string | null;
  rekanan: string;
  alamat: string | null;
  pimpinan: string | null;
  pejabat: PejabatType;
  verif: boolean;
  no_bap: string | null;
  tgl_bap: string | null;
  terima: number;
  bayar: number;
  jumlah_item: number;
  total_nilai: number;
}

function formatRp(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val || 0));
}

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function PengadaanView() {
  // 1: Pilih OPD -> 2: Pilih Unit -> 3: Daftar Pengadaan -> 4: Form Pengadaan
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [activeTab, setActiveTab] = useState<JenisPengadaan>("PERSEDIAAN");

  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [tahunAnggaran, setTahunAnggaran] = useState(2026);
  const [opds, setOpds] = useState<OpdOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [loadingScope, setLoadingScope] = useState(true);

  const [selectedOpd, setSelectedOpd] = useState<OpdOption | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<UnitOption | null>(null);
  const [searchOpd, setSearchOpd] = useState("");
  const [searchUnit, setSearchUnit] = useState("");

  // Step 3: Daftar Pengadaan
  const [searchText, setSearchText] = useState("");
  const [list, setList] = useState<PengadaanRow[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  // Step 4: Form Pengadaan
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [noBukti, setNoBukti] = useState("");
  const [tglBukti, setTglBukti] = useState(getTodayStr());
  const [selectedNotaId, setSelectedNotaId] = useState("");
  const [noPemesanan, setNoPemesanan] = useState("");
  const [tglPemesanan, setTglPemesanan] = useState("");
  const [pejabat, setPejabat] = useState<PejabatType>("PEJABAT PEMBUAT KOMITMEN");
  const [pejabatUserId, setPejabatUserId] = useState("");
  const [pejabatNama, setPejabatNama] = useState("");
  const [pejabatNip, setPejabatNip] = useState("");
  const [pejabatOptions, setPejabatOptions] = useState<PejabatUserOption[]>([]);
  const [rekanan, setRekanan] = useState("");
  const [pimpinan, setPimpinan] = useState("");
  const [alamat, setAlamat] = useState("");
  const [keterangan, setKeterangan] = useState("");

  const [notaOptions, setNotaOptions] = useState<NotaOption[]>([]);
  const [details, setDetails] = useState<PengadaanDetailLine[]>([]);

  // Modal Pilih Nota Pemesanan
  const [notaModalOpen, setNotaModalOpen] = useState(false);
  const [notaSearch, setNotaSearch] = useState("");

  // Modal Pratinjau Cetak
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printData, setPrintData] = useState<any | null>(null);

  // Status Penerimaan Barang (BAP)
  const [canTerimaBarang, setCanTerimaBarang] = useState(false);
  const [terimaTarget, setTerimaTarget] = useState<PengadaanRow | null>(null);
  const [noBapInput, setNoBapInput] = useState("");
  const [tglBapInput, setTglBapInput] = useState(getTodayStr());
  const [savingTerima, setSavingTerima] = useState(false);

  useEffect(() => {
    async function loadScope() {
      setLoadingScope(true);
      try {
        const res = await fetch("/api/penatausahaan/pengajuan/pengadaan?option=scope");
        const json = await res.json();
        if (json.success && json.data) {
          const sa = Boolean(json.data.isSuperadmin);
          setIsSuperadmin(sa);
          setCanTerimaBarang(Boolean(json.data.canTerimaBarang));
          setTahunAnggaran(json.data.tahunAnggaran || 2026);
          const listOpd: OpdOption[] = json.data.opds || [];
          const listUnit: UnitOption[] = json.data.units || [];
          setOpds(listOpd);
          setUnits(listUnit);

          if (!sa && listOpd.length === 1) {
            const defOpd = listOpd[0];
            setSelectedOpd(defOpd);
            const opdUnits = listUnit.filter((u) => u.opdId === defOpd.id);
            if (opdUnits.length === 1) {
              setSelectedUnit(opdUnits[0]);
              setCurrentStep(3);
            } else if (opdUnits.length === 0) {
              setCurrentStep(3);
            } else {
              setCurrentStep(2);
            }
          }
        }
      } catch (e) {
        console.error("Gagal memuat scope Pengadaan:", e);
      } finally {
        setLoadingScope(false);
      }
    }
    loadScope();
  }, []);

  const filteredOpds = useMemo(() => {
    const q = searchOpd.trim().toLowerCase();
    if (!q) return opds;
    return opds.filter(
      (o) =>
        o.kd_skpd.toLowerCase().includes(q) || o.nm_skpd.toLowerCase().includes(q)
    );
  }, [opds, searchOpd]);

  const opdUnits = useMemo(() => {
    if (!selectedOpd) return [];
    return units.filter((u) => u.opdId === selectedOpd.id);
  }, [units, selectedOpd]);

  const filteredUnits = useMemo(() => {
    const q = searchUnit.trim().toLowerCase();
    if (!q) return opdUnits;
    return opdUnits.filter(
      (u) =>
        u.kd_unit.toLowerCase().includes(q) || u.nm_unit.toLowerCase().includes(q)
    );
  }, [opdUnits, searchUnit]);

  async function fetchList() {
    if (!selectedOpd) return;
    setLoadingList(true);
    try {
      const p = new URLSearchParams({
        jenis: activeTab,
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd.kd_skpd,
      });
      if (selectedUnit) p.set("kd_unit", selectedUnit.kd_unit);
      if (searchText.trim()) p.set("search", searchText.trim());

      const res = await fetch(`/api/penatausahaan/pengajuan/pengadaan?${p.toString()}`);
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal memuat daftar." });
        return;
      }
      setList(json.data || []);
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    if (currentStep === 3 && selectedOpd) {
      fetchList();
    }
  }, [currentStep, selectedOpd, selectedUnit, activeTab]);

  // Load Nota Pemesanan & Pejabat PA/KPA/PPK options when Step 4 opens
  useEffect(() => {
    if (currentStep !== 4 || !selectedOpd) return;
    async function loadFormRefs() {
      try {
        const [notaRes, pjRes] = await Promise.all([
          fetch(
            `/api/penatausahaan/pengajuan/pengadaan?option=nota-pemesanan&jenis=${activeTab}&tahun=${tahunAnggaran}&kd_skpd=${encodeURIComponent(
              selectedOpd!.kd_skpd
            )}${editId ? `&excludeHeaderId=${encodeURIComponent(editId)}` : ""}`
          ),
          fetch(
            `/api/penatausahaan/pengajuan/pengadaan?option=pejabat&opdId=${encodeURIComponent(
              selectedOpd!.id
            )}`
          ),
        ]);
        const notaJson = await notaRes.json();
        const pjJson = await pjRes.json();
        if (notaJson.success) setNotaOptions(notaJson.data || []);
        if (pjJson.success) setPejabatOptions(pjJson.data || []);
      } catch {
        // ignore
      }
    }
    loadFormRefs();
  }, [currentStep, selectedOpd, activeTab, tahunAnggaran, editId]);

  const filteredNotaOptions = useMemo(() => {
    const q = notaSearch.trim().toLowerCase();
    if (!q) return notaOptions;
    return notaOptions.filter(
      (n) =>
        n.no_pemesanan.toLowerCase().includes(q) ||
        n.nm_sub_kegiatan.toLowerCase().includes(q) ||
        n.nm_rek6.toLowerCase().includes(q)
    );
  }, [notaOptions, notaSearch]);

  function handleSelectOpd(opd: OpdOption) {
    setSelectedOpd(opd);
    setSelectedUnit(null);
    const hasUnits = units.some((u) => u.opdId === opd.id);
    setCurrentStep(hasUnits ? 2 : 3);
  }

  function handleSelectUnit(unit: UnitOption | null) {
    setSelectedUnit(unit);
    setCurrentStep(3);
  }

  async function openCreateForm() {
    if (!selectedOpd) return;
    setBanner(null);
    setEditId(null);
    setNoBukti("");
    setTglBukti(getTodayStr());
    setSelectedNotaId("");
    setNoPemesanan("");
    setTglPemesanan("");
    setPejabat("PEJABAT PEMBUAT KOMITMEN");
    setPejabatUserId("");
    setPejabatNama("");
    setPejabatNip("");
    setRekanan("");
    setPimpinan("");
    setAlamat("");
    setKeterangan("");
    setDetails([]);
    setCurrentStep(4);

    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan?option=next-nomor&jenis=${activeTab}&tahun=${tahunAnggaran}&kd_skpd=${encodeURIComponent(
          selectedOpd.kd_skpd
        )}${selectedUnit?.kd_unit ? `&kd_unit=${encodeURIComponent(selectedUnit.kd_unit)}` : ""}`
      );
      const json = await res.json();
      if (json.success && json.data?.no_bukti) {
        setNoBukti(json.data.no_bukti);
      }
    } catch {
      // ignore
    }
  }

  async function openEditForm(id: string) {
    setBanner(null);
    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan/${id}?jenis=${activeTab}`
      );
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal memuat detail." });
        return;
      }
      const d = json.data;
      setEditId(d.id);
      setNoBukti(d.no_bukti);
      setTglBukti(d.tgl_bukti);
      setSelectedNotaId("");
      setNoPemesanan(d.no_pemesanan || "");
      setTglPemesanan(d.tgl_pemesanan || "");
      setPejabat(
        d.pejabat === "PEJABAT PENGADAAN"
          ? "PEJABAT PENGADAAN"
          : "PEJABAT PEMBUAT KOMITMEN"
      );
      setPejabatUserId(d.pejabatUserId || "");
      setPejabatNama(d.pejabatNama || "");
      setPejabatNip(d.pejabatNip || "");
      setRekanan(d.rekanan || "");
      setPimpinan(d.pimpinan || "");
      setAlamat(d.alamat || "");
      setKeterangan(d.keterangan || "");
      setDetails(
        (d.details || []).map((it: any) => ({
          kd_sub_kegiatan: it.kd_sub_kegiatan,
          nm_sub_kegiatan: it.nm_sub_kegiatan,
          kd_rek6: it.kd_rek6,
          nm_rek6: it.nm_rek6,
          kd_barang: it.kd_barang,
          nm_barang: it.nm_barang,
          jumlah: Number(it.jumlah || 0),
          harga: Number(it.harga || 0),
          satuan: it.satuan,
        }))
      );
      setCurrentStep(4);
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  async function handleSelectNota(notaId: string) {
    setSelectedNotaId(notaId);
    if (!notaId) return;
    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan?option=nota-detail&notaId=${encodeURIComponent(
          notaId
        )}`
      );
      const json = await res.json();
      if (!json.success || !json.data) return;
      const n = json.data;
      setNoPemesanan(n.no_pemesanan || "");
      setTglPemesanan(n.tgl_pemesanan || "");
      setPejabat(
        n.tujuan === "PEJABAT PENGADAAN"
          ? "PEJABAT PENGADAAN"
          : "PEJABAT PEMBUAT KOMITMEN"
      );
      if (!keterangan && n.keterangan) {
        setKeterangan(n.keterangan);
      }
      setDetails(
        (n.details || []).map((it: any) => ({
          kd_sub_kegiatan: n.kd_sub_kegiatan,
          nm_sub_kegiatan: n.nm_sub_kegiatan,
          kd_rek6: n.kd_rek6,
          nm_rek6: n.nm_rek6,
          kd_barang: it.kd_barang,
          nm_barang: it.nm_barang,
          jumlah: Number(it.jumlah || 0),
          harga: Number(it.harga || 0),
          satuan: it.satuan,
        }))
      );
    } catch {
      // ignore
    }
  }

  async function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOpd) return;
    setBanner(null);

    if (!rekanan.trim()) {
      setBanner({ type: "error", text: "Nama Rekanan wajib diisi." });
      return;
    }
    if (details.length === 0) {
      setBanner({
        type: "error",
        text: "Rincian barang pengadaan masih kosong. Pilih Nota Pemesanan terlebih dahulu.",
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        jenis: activeTab,
        no_bukti: noBukti.trim(),
        tgl_bukti: tglBukti,
        no_pemesanan: noPemesanan.trim() || null,
        tgl_pemesanan: tglPemesanan || null,
        tahunAnggaran,
        kd_skpd: selectedOpd.kd_skpd,
        nm_skpd: selectedOpd.nm_skpd,
        kd_unit: selectedUnit?.kd_unit || null,
        nm_unit: selectedUnit?.nm_unit || null,
        keterangan: keterangan.trim() || null,
        rekanan: rekanan.trim(),
        alamat: alamat.trim() || null,
        pimpinan: pimpinan.trim() || null,
        pejabat,
        pejabatUserId: pejabatUserId || null,
        pejabatNama: pejabatNama.trim() || null,
        pejabatNip: pejabatNip.trim() || null,
        details,
      };

      const url = editId
        ? `/api/penatausahaan/pengajuan/pengadaan/${editId}`
        : "/api/penatausahaan/pengajuan/pengadaan";
      const res = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal menyimpan dokumen." });
        return;
      }

      setBanner({
        type: "success",
        text: `Dokumen Pengadaan ${json.data?.no_bukti || ""} berhasil disimpan.`,
      });
      setCurrentStep(3);
    } catch {
      setBanner({ type: "error", text: "Terjadi kesalahan saat menyimpan." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleVerif(row: PengadaanRow) {
    try {
      const res = await fetch(`/api/penatausahaan/pengajuan/pengadaan/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis: activeTab, verif: !row.verif }),
      });
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal mengubah verifikasi." });
        return;
      }
      await fetchList();
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  function openTerimaModal(row: PengadaanRow) {
    setBanner(null);
    setTerimaTarget(row);
    setNoBapInput(row.no_bap || "");
    setTglBapInput(row.tgl_bap || getTodayStr());
  }

  async function handleSubmitTerima(e: React.FormEvent) {
    e.preventDefault();
    if (!terimaTarget) return;
    if (!noBapInput.trim() || !tglBapInput.trim()) {
      setBanner({ type: "error", text: "No. BAP dan Tanggal BAP wajib diisi." });
      return;
    }
    setSavingTerima(true);
    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan/${terimaTarget.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "terima",
            jenis: activeTab,
            no_bap: noBapInput.trim(),
            tgl_bap: tglBapInput.trim(),
          }),
        }
      );
      const json = await res.json();
      if (!json.success) {
        setBanner({
          type: "error",
          text: json.error || "Gagal menyimpan status penerimaan barang.",
        });
        return;
      }
      setBanner({
        type: "success",
        text: `Status pengadaan barang untuk "${terimaTarget.no_bukti}" berhasil disimpan (BAP: ${noBapInput.trim()}).`,
      });
      setTerimaTarget(null);
      await fetchList();
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    } finally {
      setSavingTerima(false);
    }
  }

  async function handleBatalTerima(row: PengadaanRow) {
    if (
      !confirm(
        `Batalkan status penerimaan barang untuk "${row.no_bukti}"? No. BAP dan Tanggal BAP akan dikosongkan.`
      )
    ) {
      return;
    }
    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan/${row.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "batal-terima",
            jenis: activeTab,
          }),
        }
      );
      const json = await res.json();
      if (!json.success) {
        setBanner({
          type: "error",
          text: json.error || "Gagal membatalkan penerimaan barang.",
        });
        return;
      }
      setBanner({
        type: "success",
        text: `Status penerimaan barang untuk "${row.no_bukti}" berhasil dibatalkan.`,
      });
      await fetchList();
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  async function handleDelete(id: string, nomor: string) {
    if (!confirm(`Hapus dokumen Pengadaan "${nomor}"?`)) return;
    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan/${id}?jenis=${activeTab}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal menghapus dokumen." });
        return;
      }
      setBanner({ type: "success", text: `Dokumen "${nomor}" berhasil dihapus.` });
      await fetchList();
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  async function handleOpenPrint(id: string) {
    setBanner(null);
    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/pengadaan/${id}?jenis=${activeTab}`
      );
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal memuat pratinjau." });
        return;
      }
      setPrintData(json.data);
      setShowPrintModal(true);
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  const grandTotalForm = useMemo(
    () => details.reduce((acc, d) => acc + d.jumlah * d.harga, 0),
    [details]
  );

  return (
    <div className="space-y-6">
      <div className="space-y-6 print:hidden">
        {/* HEADER + STEPPER (seragam dengan NotaPemesananView & KwitansiView) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#5E0E14] to-[#88131A] text-white flex items-center justify-center shadow-sm">
                <PackageCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Pengadaan Barang (Persediaan &amp; Modal)
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#5E0E14]/10 text-[#5E0E14] text-[11px] font-bold">
                    TA {tahunAnggaran}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Penerimaan barang Persediaan &amp; Pengadaan Belanja Modal berdasarkan Nota Pemesanan.
                </p>
              </div>
            </div>

            {selectedOpd && (
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs">
                <Building2 className="w-4 h-4 text-[#88131A] shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-slate-800 truncate">
                    {selectedOpd.kd_skpd} - {selectedOpd.nm_skpd}
                  </div>
                  {selectedUnit && (
                    <div className="text-[11px] text-slate-500 truncate">
                      Unit: {selectedUnit.kd_unit} - {selectedUnit.nm_unit}
                    </div>
                  )}
                </div>
                {isSuperadmin && (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="ml-2 px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-[#88131A] cursor-pointer"
                  >
                    Ganti
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Stepper Progress Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
            {[
              { step: 1, label: "1. Pilih OPD", icon: Building2 },
              { step: 2, label: "2. Pilih Unit", icon: GitBranch },
              { step: 3, label: "3. Daftar Pengadaan", icon: PackageCheck },
              { step: 4, label: "4. Form Pengadaan", icon: FileText },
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
                    (!selectedOpd ||
                      (s.step === 3 && currentStep < 3) ||
                      (s.step === 4 && currentStep < 4))
                  }
                  onClick={() => {
                    if (s.step < currentStep) setCurrentStep(s.step as any);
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
                    <div className="text-[11px] font-extrabold truncate">{s.label}</div>
                    <div className="text-[10px] opacity-80 truncate">
                      {s.step === 1 && (selectedOpd ? selectedOpd.kd_skpd : "Belum dipilih")}
                      {s.step === 2 && (selectedUnit ? selectedUnit.kd_unit : "Seluruh Unit")}
                      {s.step === 3 && `${list.length} Dokumen`}
                      {s.step === 4 && (noBukti || "Formulir Baru")}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* FEEDBACK BANNER */}
        {banner && (
          <div
            className={`p-4 rounded-xl flex items-center justify-between text-xs font-semibold ${banner.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-rose-50 text-rose-800 border border-rose-200"
              }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAHAP 1: PILIH OPD (persis seperti KwitansiView & NotaPemesananView) */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 animate-in fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#991B1B]" />
                  <span>Tahap 1: Pilih Perangkat Daerah (OPD)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih Organisasi Perangkat Daerah yang akan mengelola pengadaan barang
                </p>
              </div>
            </div>

            {loadingScope ? (
              <div className="py-12 text-center text-xs text-slate-400">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-rose-600" />
                Memeriksa hak akses OPD...
              </div>
            ) : (
              <div className="space-y-4">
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
                          className={`p-4 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${isSelected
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
                              handleSelectOpd(opd);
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

        {/* TAHAP 2: PILIH SUB UNIT KERJA */}
        {currentStep === 2 && selectedOpd && (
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
                    {selectedOpd.kd_skpd} - {selectedOpd.nm_skpd}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Ganti OPD</span>
              </button>
            </div>

            <div className="space-y-4">
              {opdUnits.length > 0 && (
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={searchUnit}
                    onChange={(e) => setSearchUnit(e.target.value)}
                    placeholder="Cari Sub Unit (Puskesmas, Kelurahan, Lab, dll)..."
                    className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#991B1B]/20 focus:border-[#991B1B]"
                  />
                </div>
              )}

              {opdUnits.length === 0 ? (
                <div className="p-8 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-red-100 text-[#991B1B] flex items-center justify-center mx-auto">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div className="max-w-md mx-auto">
                    <h3 className="text-sm font-bold text-slate-900">
                      OPD Tidak Memiliki Sub Unit Kerja
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Perangkat Daerah ini ({selectedOpd.nm_skpd}) tidak memiliki Sub Unit. Seluruh anggaran dikelola langsung oleh Unit Induk SKPD.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectUnit(null)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] text-white text-xs font-bold shadow-md hover:from-[#46090E] hover:to-[#7F1D1D] transition-all cursor-pointer"
                  >
                    <span>Lanjut Menggunakan Unit Induk SKPD</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : filteredUnits.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  Tidak ada Sub Unit yang sesuai dengan pencarian &quot;{searchUnit}&quot;.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-1 gap-3 max-h-[460px] overflow-y-auto p-1">
                  <div
                    onClick={() => handleSelectUnit(null)}
                    className="p-4 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#991B1B] hover:bg-slate-50 transition-all flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <span className="font-mono text-xs font-bold text-[#88131A] bg-red-100/60 px-2 py-0.5 rounded">
                        {selectedOpd.kd_skpd}
                      </span>
                      <div className="font-bold text-sm text-slate-900 mt-1">
                        Seluruh Unit Kerja / SKPD Induk
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Tampilkan seluruh dokumen pengadaan di bawah OPD induk
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectUnit(null);
                      }}
                      className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                    >
                      <span>Pilih Induk</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {filteredUnits.map((unit) => {
                    const isSelected = selectedUnit?.id === unit.id;
                    return (
                      <div
                        key={unit.id}
                        onClick={() => setSelectedUnit(unit)}
                        className={`p-4 rounded-xl border-2 transition-all flex items-center justify-between gap-3 ${isSelected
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
                            handleSelectUnit(unit);
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] hover:from-[#46090E] hover:to-[#7F1D1D] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                          title="Pilih Sub Unit ini dan lanjut ke Tahap 3"
                        >
                          <span>Next</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Tahap 1 (Ganti OPD)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAHAP 3: DAFTAR PENGADAAN (2 TAB: BELANJA PERSEDIAAN & BELANJA MODAL) */}
        {currentStep === 3 && selectedOpd && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-[#88131A]" />
                  <span>Tahap 3: Daftar Pengadaan Barang</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeTab === "PERSEDIAAN"
                    ? "Pengadaan Belanja Persediaan"
                    : "Pengadaan Belanja Modal"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("PERSEDIAAN")}
                    className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer transition ${activeTab === "PERSEDIAAN"
                      ? "bg-[#5E0E14] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    Belanja Persediaan
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("MODAL")}
                    className={`px-3.5 py-1.5 rounded-lg font-bold cursor-pointer transition ${activeTab === "MODAL"
                      ? "bg-[#5E0E14] text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    Belanja Modal
                  </button>
                </div>

                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#88131A] hover:opacity-95 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    Buat {activeTab === "PERSEDIAAN" ? "Pengadaan Persediaan" : "Pengadaan Modal"}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex gap-2 text-xs">
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchList()}
                placeholder="Cari no bukti, no pemesanan, atau nama rekanan..."
                className="flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={fetchList}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold cursor-pointer inline-flex items-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Cari</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold">
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-10">No</th>
                    <th className="border-b border-slate-200 px-3 py-3 text-left">
                      No. Bukti &amp; Tanggal
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-left">
                      Nota Pemesanan
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-left">
                      Rekanan &amp; Pejabat
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-14">Item</th>
                    <th className="border-b border-slate-200 px-3 py-3 text-right w-36">
                      Total Nilai (Rp)
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-24">
                      Verifikasi
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-28">
                      Terima
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-24">
                      Bayar
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingList ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-500">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#88131A]" />
                        Memuat daftar pengadaan...
                      </td>
                    </tr>
                  ) : list.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        Belum ada data{" "}
                        {activeTab === "PERSEDIAAN"
                          ? "Belanja Persediaan"
                          : "Belanja Modal"}
                        .
                      </td>
                    </tr>
                  ) : (
                    list.map((r, idx) => {
                      const isLocked = Number(r.terima || 0) === 1;
                      return (
                        <tr key={r.id} className="hover:bg-slate-50 border-b border-slate-100">
                          <td className="px-3 py-2.5 text-center">{idx + 1}</td>
                          <td className="px-3 py-2.5">
                            <div className="font-mono font-bold text-slate-900">{r.no_bukti}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{r.tgl_bukti}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-mono text-slate-800">{r.no_pemesanan || "-"}</div>
                            {r.tgl_pemesanan && (
                              <div className="text-[11px] text-slate-500 font-mono">
                                {r.tgl_pemesanan}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-slate-800">{r.rekanan}</div>
                            <div className="text-[11px] text-slate-500">
                              {r.pimpinan ? `Pimp: ${r.pimpinan} | ` : ""}
                              {r.pejabat}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono">{r.jumlah_item}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                            {formatRp(r.total_nilai)}
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${r.verif
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-amber-100 text-amber-800"
                                }`}
                            >
                              <ShieldCheck className="w-3 h-3" />
                              <span>{r.verif ? "Sudah" : "Belum"}</span>
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <div className="flex flex-col items-center gap-0.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${r.terima === 1
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-100 text-slate-600"
                                  }`}
                              >
                                <PackageCheck className="w-3 h-3" />
                                <span>{r.terima === 1 ? "Sudah" : "Belum"}</span>
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${r.bayar === 1
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                                }`}
                            >
                              <span>{r.bayar === 1 ? "Sudah" : "Belum"}</span>
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenPrint(r.id)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                                title="Pratinjau Cetak"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              {canTerimaBarang &&
                                (r.terima === 1 ? (
                                  <button
                                    type="button"
                                    disabled={Number(r.bayar || 0) === 1}
                                    onClick={() => Number(r.bayar || 0) !== 1 && handleBatalTerima(r)}
                                    className={`p-1.5 rounded-lg ${Number(r.bayar || 0) === 1
                                        ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                                        : "bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                                      }`}
                                    title={
                                      Number(r.bayar || 0) === 1
                                        ? "Terkunci: Pengadaan sudah dibayar"
                                        : "Batalkan Penerimaan Barang"
                                    }
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openTerimaModal(r)}
                                    className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer"
                                    title="Terima Barang (Input BAP)"
                                  >
                                    <PackageCheck className="w-3.5 h-3.5" />
                                  </button>
                                ))}
                              <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => !isLocked && openEditForm(r.id)}
                                className={`p-1.5 rounded-lg ${isLocked
                                  ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                                  : "bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                                  }`}
                                title={isLocked ? "Terkunci: Barang sudah diterima" : "Edit"}
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isLocked}
                                onClick={() => !isLocked && handleDelete(r.id, r.no_bukti)}
                                className={`p-1.5 rounded-lg ${isLocked
                                  ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                                  : "bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                                  }`}
                                title={isLocked ? "Terkunci: Barang sudah diterima" : "Hapus"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAHAP 4: FORM PENGADAAN */}
        {currentStep === 4 && selectedOpd && (
          <form onSubmit={handleSubmitForm} className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#88131A]" />
                  <span>
                    {editId ? "Ubah" : "Formulir"}{" "}
                    {activeTab === "PERSEDIAAN"
                      ? "Pengadaan Barang Persediaan"
                      : "Pengadaan Belanja Modal"}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Daftar Pengadaan
                </button>
              </div>

              {/* 1. INFORMASI DOKUMEN & NOTA PEMESANAN */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <FileText className="w-4 h-4 text-[#88131A]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    1. Informasi Bukti &amp; Nota Pemesanan
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      No. Bukti <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={noBukti}
                      onChange={(e) => setNoBukti(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Tanggal Bukti <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={tglBukti}
                      onChange={(e) => setTglBukti(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Tahun Anggaran
                    </label>
                    <input
                      type="text"
                      disabled
                      value={tahunAnggaran}
                      className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-100 text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                      Jenis Pejabat <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={pejabat}
                      onChange={(e) => setPejabat(e.target.value as PejabatType)}
                      className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:outline-none"
                    >
                      <option value="PEJABAT PEMBUAT KOMITMEN">PEJABAT PEMBUAT KOMITMEN</option>
                      <option value="PEJABAT PENGADAAN">PEJABAT PENGADAAN</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nama Pejabat
                    </label>
                    <select
                      value={pejabatUserId}
                      onChange={(e) => {
                        const uid = e.target.value;
                        setPejabatUserId(uid);
                        const found = pejabatOptions.find((p) => p.id === uid);
                        if (found) {
                          setPejabatNama(found.nama);
                          setPejabatNip(found.nip || "");
                        } else {
                          setPejabatNama("");
                          setPejabatNip("");
                        }
                      }}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none"
                    >
                      <option value="">-- Pilih Pejabat --</option>
                      {pejabatOptions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      NIP Pejabat
                    </label>
                    <input
                      type="text"
                      value={pejabatNip}
                      onChange={(e) => setPejabatNip(e.target.value)}
                      placeholder="Otomatis terisi saat memilih pejabat"
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      No. Pemesanan
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={noPemesanan}
                        onChange={(e) => setNoPemesanan(e.target.value)}
                        placeholder="Pilih dari Nota Pemesanan..."
                        className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setNotaSearch("");
                          setNotaModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5E0E14] hover:bg-[#46090E] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Pilih Nota</span>
                      </button>
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Tanggal Pemesanan
                    </label>
                    <input
                      type="date"
                      value={tglPemesanan}
                      onChange={(e) => setTglPemesanan(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                    />
                  </div>
                  <div className="md:col-span-4">
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Keterangan
                    </label>
                    <input
                      type="text"
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      placeholder="Keterangan pengadaan / penerimaan barang"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CARD 2: INFORMASI PENYEDIA / REKANAN */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <UserCheck className="w-4 h-4 text-[#88131A]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  2. Informasi Penyedia / Rekanan
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nama Rekanan / Penyedia <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={rekanan}
                    onChange={(e) => setRekanan(e.target.value)}
                    placeholder="Nama perusahaan / toko / penyedia"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                  />
                </div>
                <div className="md:col-span-6">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nama Pimpinan
                  </label>
                  <input
                    type="text"
                    value={pimpinan}
                    onChange={(e) => setPimpinan(e.target.value)}
                    placeholder="Nama direktur / pimpinan rekanan"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                  />
                </div>
                <div className="md:col-span-12">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Alamat Rekanan
                  </label>
                  <input
                    type="text"
                    value={alamat}
                    onChange={(e) => setAlamat(e.target.value)}
                    placeholder="Alamat lengkap penyedia"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* CARD 3: RINCIAN BARANG PENGADAAN */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Package className="w-4 h-4 text-[#88131A]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    3. Rincian Barang Pengadaan
                  </h3>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold">
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-10">
                          No
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-left">
                          Sub Kegiatan &amp; Rekening
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-left w-32">
                          Kode Barang
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-left">
                          Nama Barang
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-24">
                          Jumlah
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-24">
                          Satuan
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-right w-32">
                          Harga (Rp)
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-right w-36">
                          Total (Rp)
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-14">
                          Hapus
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-10 text-center text-slate-400">
                            Pilih <strong>Nota Pemesanan</strong> di atas untuk memuat rincian barang.
                          </td>
                        </tr>
                      ) : (
                        details.map((d, idx) => (
                          <tr key={idx} className="border-b border-slate-100">
                            <td className="px-3 py-2 text-center">{idx + 1}</td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-slate-800">{d.kd_sub_kegiatan}</div>
                              <div className="text-[11px] text-slate-500">{d.kd_rek6}</div>
                            </td>
                            <td className="px-3 py-2 font-mono">{d.kd_barang}</td>
                            <td className="px-3 py-2 font-medium">{d.nm_barang}</td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                step="any"
                                min={0.01}
                                value={d.jumlah}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setDetails((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, jumlah: v } : row
                                    )
                                  );
                                }}
                                className="w-full px-2 py-1 border border-slate-300 rounded-lg text-right font-mono"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">{d.satuan}</td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                step="any"
                                min={0}
                                value={d.harga}
                                onChange={(e) => {
                                  const h = Number(e.target.value);
                                  setDetails((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, harga: h } : row
                                    )
                                  );
                                }}
                                className="w-full px-2 py-1 border border-slate-300 rounded-lg text-right font-mono"
                              />
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-bold">
                              {formatRp(d.jumlah * d.harga)}
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setDetails((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    {details.length > 0 && (
                      <tfoot>
                        <tr className="bg-slate-50 font-bold">
                          <td colSpan={7} className="px-3 py-2.5 text-right">
                            GRAND TOTAL PENGADAAN
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-[#5E0E14]">
                            {formatRp(grandTotalForm)}
                          </td>
                          <td />
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#88131A] hover:opacity-95 text-xs font-bold text-white shadow-sm cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Simpan Pengadaan</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* MODAL PILIH NOTA PEMESANAN */}
      {notaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-5 print:hidden">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[86vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#88131A]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Pilih Nota Pemesanan
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Pilih dokumen Nota Pemesanan untuk memuat rincian barang secara otomatis.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotaModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3.5 pb-2 text-xs">
              <input
                type="text"
                value={notaSearch}
                onChange={(e) => setNotaSearch(e.target.value)}
                placeholder="Cari nomor pemesanan, sub kegiatan, atau rekening..."
                className="w-full sm:w-96 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex-1 overflow-auto px-5 pb-4">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-slate-100 text-slate-700 z-10">
                  <tr>
                    <th className="border border-slate-200 px-2.5 py-2 text-center w-10">No</th>
                    <th className="border border-slate-200 px-2.5 py-2 text-left">
                      No. Pemesanan &amp; Tanggal
                    </th>
                    <th className="border border-slate-200 px-2.5 py-2 text-left">
                      Sub Kegiatan &amp; Rekening
                    </th>
                    <th className="border border-slate-200 px-2.5 py-2 text-right w-32">
                      Total Nilai (Rp)
                    </th>
                    <th className="border border-slate-200 px-2.5 py-2 text-center w-28">
                      Status
                    </th>
                    <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNotaOptions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        Tidak ada Nota Pemesanan yang tersedia.
                      </td>
                    </tr>
                  ) : (
                    filteredNotaOptions.map((n, idx) => (
                      <tr key={n.id} className="hover:bg-slate-50">
                        <td className="border border-slate-200 px-2.5 py-2 text-center">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-200 px-2.5 py-2">
                          <div className="font-mono font-bold text-slate-900">
                            {n.no_pemesanan}
                          </div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {n.tgl_pemesanan}
                          </div>
                        </td>
                        <td className="border border-slate-200 px-2.5 py-2">
                          <div className="font-semibold text-slate-800">
                            {n.kd_sub_kegiatan} - {n.nm_sub_kegiatan}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {n.kd_rek6} - {n.nm_rek6}
                          </div>
                        </td>
                        <td className="border border-slate-200 px-2.5 py-2 text-right font-mono font-bold">
                          {formatRp(n.total_nilai)}
                        </td>
                        <td className="border border-slate-200 px-2.5 py-2 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${n.isOrdered
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                              }`}
                          >
                            {n.isOrdered ? "Sudah Diorder" : "Belum Diorder"}
                          </span>
                        </td>
                        <td className="border border-slate-200 px-2.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={async () => {
                              await handleSelectNota(n.id);
                              setNotaModalOpen(false);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#5E0E14] hover:bg-[#46090E] text-white font-bold text-[11px] cursor-pointer"
                          >
                            Pilih
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU DOKUMEN PENGADAAN / BAST */}
      {showPrintModal &&
        printData &&
        (() => {
          const total = (printData.details || []).reduce(
            (acc: number, it: any) => acc + Number(it.total || 0),
            0
          );

          const handleCetakSekarang = () => {
            const el = document.getElementById("pengadaan-print-area");
            if (!el) {
              window.print();
              return;
            }
            const iframe = document.createElement("iframe");
            iframe.style.position = "fixed";
            iframe.style.right = "0";
            iframe.style.bottom = "0";
            iframe.style.width = "0";
            iframe.style.height = "0";
            iframe.style.border = "0";
            document.body.appendChild(iframe);

            const doc = iframe.contentWindow?.document;
            if (!doc) {
              document.body.removeChild(iframe);
              window.print();
              return;
            }
            const stylesHtml = Array.from(
              document.querySelectorAll('link[rel="stylesheet"], style')
            )
              .map((n) => n.outerHTML)
              .join("\n");

            doc.open();
            doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <base href="${window.location.origin}/" />
  <title>Pengadaan - ${printData.no_bukti || ""}</title>
  ${stylesHtml}
  <style>
    @page { size: A4 portrait; margin: 14mm 16mm; }
    html, body { background: #fff !important; color: #000 !important; margin: 0 !important; padding: 0 !important; }
    #pengadaan-print-area { padding: 0 !important; margin: 0 !important; width: 100% !important; }
  </style>
</head>
<body><div id="pengadaan-print-area" class="${el.className}">${el.innerHTML}</div></body>
</html>`);
            doc.close();
            setTimeout(() => {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
              setTimeout(() => {
                if (document.body.contains(iframe)) document.body.removeChild(iframe);
              }, 1000);
            }, 300);
          };

          return (
            <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
                <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between bg-slate-50 print:hidden">
                  <div className="flex items-center gap-2">
                    <Printer className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-sm font-bold text-gray-900">
                      Pratinjau Dokumen{" "}
                      {activeTab === "PERSEDIAAN"
                        ? "Pengadaan Barang Persediaan"
                        : "Pengadaan Belanja Modal"}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCetakSekarang}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Cetak Sekarang
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPrintModal(false)}
                      className="text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div
                  id="pengadaan-print-area"
                  className="p-8 overflow-y-auto font-serif text-[12px] leading-snug text-black bg-white"
                >
                  <div className="text-center text-[18px] font-bold underline uppercase tracking-wide mb-6">
                    ORDER PEMBELIAN (OP)
                  </div>

                  {(() => {
                    const tglBuktiFormatted = printData.tgl_bukti
                      ? new Date(`${printData.tgl_bukti}T00:00:00`).toLocaleDateString(
                        "id-ID",
                        {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        }
                      )
                      : "-";
                    const firstRek = printData.details?.[0]?.nm_rek6 || "";
                    const untukText =
                      printData.keterangan ||
                      (firstRek
                        ? `${firstRek}, pada ${printData.nm_skpd} Kabupaten Tapanuli Selatan.`
                        : printData.nm_skpd);

                    return (
                      <table className="w-full text-[12px] mb-4">
                        <tbody>
                          <tr>
                            <td className="w-36 py-0.5 align-top">Nomor</td>
                            <td className="w-4 py-0.5 align-top">:</td>
                            <td className="py-0.5">{printData.no_bukti}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 align-top">Tanggal</td>
                            <td className="py-0.5 align-top">:</td>
                            <td className="py-0.5">{tglBuktiFormatted}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 align-top">Kepada Yth.</td>
                            <td className="py-0.5 align-top">:</td>
                            <td className="py-0.5">{printData.rekanan}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 align-top">Alamat</td>
                            <td className="py-0.5 align-top">:</td>
                            <td className="py-0.5">{printData.alamat || "-"}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 align-top">Untuk</td>
                            <td className="py-0.5 align-top">:</td>
                            <td className="py-0.5">{untukText}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 align-top">Kepentingan</td>
                            <td className="py-0.5 align-top">:</td>
                            <td className="py-0.5">{printData.nm_skpd}</td>
                          </tr>
                        </tbody>
                      </table>
                    );
                  })()}

                  <table className="w-full border-collapse text-[11.5px] mb-5">
                    <thead>
                      <tr>
                        <th className="border border-black px-2 py-1 text-center w-10">NO.</th>
                        <th className="border border-black px-2 py-1 text-center">NAMA BARANG</th>
                        <th className="border border-black px-2 py-1 text-center w-28">
                          MEREK/TYPE
                        </th>
                        <th className="border border-black px-2 py-1 text-center w-28">VOLUME</th>
                        <th className="border border-black px-2 py-1 text-center w-28">HARGA</th>
                        <th className="border border-black px-2 py-1 text-center w-32">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(printData.details || []).map((it: any, i: number) => (
                        <tr key={it.id || i}>
                          <td className="border border-black px-2 py-1 text-center">{i + 1}</td>
                          <td className="border border-black px-2 py-1">{it.nm_barang}</td>
                          <td className="border border-black px-2 py-1 text-center"></td>
                          <td className="border border-black px-2 py-1 text-center">
                            {Number(it.jumlah || 0).toFixed(2)} {it.satuan}
                          </td>
                          <td className="border border-black px-2 py-1 text-right">
                            {formatRp(it.harga)}
                          </td>
                          <td className="border border-black px-2 py-1 text-right">
                            {formatRp(it.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="border border-black px-2 py-1"></td>
                        <td
                          colSpan={4}
                          className="border border-black px-2 py-1 font-bold tracking-widest"
                        >
                          T O T A L :
                        </td>
                        <td className="border border-black px-2 py-1 text-right font-bold">
                          {formatRp(total)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>

                  <div className="grid grid-cols-2 gap-8 mt-6 text-center text-[12px]">
                    <div>
                      <div>Yang menerima order barang,</div>
                      <div className="font-bold uppercase">{printData.rekanan}</div>
                      <div className="h-14" />
                      <div className="font-bold uppercase">
                        {printData.pimpinan || "........................................"}
                      </div>
                      <div>Direktur /Pengawas</div>
                    </div>
                    <div>
                      <div>Yang mengorder barang,</div>
                      <div className="font-bold uppercase">{printData.pejabat}</div>
                      <div className="h-14" />
                      <div className="font-bold uppercase">
                        {printData.pejabatNama || "........................................"}
                      </div>
                      <div>NIP. {printData.pejabatNip || "-"}</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      {/* MODAL INPUT STATUS PENERIMAAN BARANG (BAP) */}
      {terimaTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-[#88131A]" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Status Penerimaan Barang (BAP)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTerimaTarget(null)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitTerima} className="p-5 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
                <div>
                  <span className="text-slate-500">No. Bukti:</span>{" "}
                  <span className="font-mono font-bold text-slate-900">
                    {terimaTarget.no_bukti}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Rekanan:</span>{" "}
                  <span className="font-semibold text-slate-800">
                    {terimaTarget.rekanan}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  No. BAP <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={noBapInput}
                  onChange={(e) => setNoBapInput(e.target.value)}
                  placeholder="Contoh: 020/001/BAP/2026"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#88131A]/30 focus:border-[#88131A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal BAP <span className="text-red-600">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={tglBapInput}
                  onChange={(e) => setTglBapInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#88131A]/30 focus:border-[#88131A]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setTerimaTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingTerima}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#88131A] hover:bg-[#6e0f15] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingTerima ? "Menyimpan..." : "Simpan & Terima Barang"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
