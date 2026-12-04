"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import SearchableSelect from "@/components/ui/SearchableSelect";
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
  Layers,
  Trash2,
  Pencil,
  Printer,
  CheckCircle2,
  AlertCircle,
  Eye,
  X,
  Check,
  RotateCcw,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  CreditCard,
  Wallet,
} from "lucide-react";
import { formatRupiah, terbilang } from "@/lib/utils";
import ActionBanner, { ActionFeedback } from "@/components/ui/ActionBanner";
import PaginationBar from "@/components/ui/PaginationBar";
import ConfirmDeleteDialog from "@/components/ui/ConfirmDeleteDialog";
import SppPrintModal from "@/components/penatausahaan/SppPrintModal";

export type JenisSppType =
  | "UP"
  | "GU"
  | "GU_NIHIL"
  | "TU"
  | "TU_NIHIL"
  | "LS_GAJI"
  | "LS_BARANG_JASA"
  | "UP_KKPD"
  | "GU_KKPD";

export interface SppManagementViewProps {
  jenisSpp: JenisSppType;
  title: string;
  subtitle: string;
  badgeLabel: string;
  badgeColor?: string;
}

interface OpdItem {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  singkatan?: string | null;
  kepalaNama?: string | null;
  kepalaNip?: string | null;
  kepalaJabatan?: string | null;
}

interface UnitItem {
  id: string;
  opdId: string;
  kd_unit: string;
  nm_unit: string;
  kepalaNama?: string | null;
  kepalaNip?: string | null;
  nama_penerima?: string | null;
  bank_penerima?: string | null;
  rek_penerima?: string | null;
}

interface ScopeResponse {
  session: {
    userId: string;
    username: string;
    namaLengkap: string;
    roleKode?: string;
    roleNama?: string;
    isCrossOpd: boolean;
    opdId?: string | null;
    unitKerjaId?: string | null;
  };
  opds: OpdItem[];
  units: UnitItem[];
}

interface SppHeaderItem {
  id: string;
  tahunAnggaran: number;
  no_spp: string;
  tgl_spp: string;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit: string | null;
  nm_unit: string | null;
  opdId: string;
  unitKerjaId: string | null;
  jenis_spp: string;
  bulan?: number | null;
  keperluan: string;
  nilai: number;
  no_spd?: string | null;
  tgl_spd?: string | null;
  nama_penerima?: string | null;
  bank_penerima?: string | null;
  rek_penerima?: string | null;
  npwp_penerima?: string | null;
  bendaharaNama?: string | null;
  bendaharaNip?: string | null;
  kasubagNama?: string | null;
  kasubagNip?: string | null;
  kasubagJabatan?: string | null;
  pptkNama?: string | null;
  pptkNip?: string | null;
  paKpaNama?: string | null;
  paKpaNip?: string | null;
  status: string;
  isLocked?: boolean;
  spmNo?: string | null;
  spmId?: string | null;
  keterangan?: string | null;
  rekeningCount: number;
  createdAt: string;
  updatedAt: string;
}

interface SppRincianItem {
  id?: string;
  kd_program: string;
  nm_program: string;
  kd_kegiatan: string;
  nm_kegiatan: string;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
  sisaSpd?: number;
  sumberDana?: string | null;
  kwitansiId?: string | null;
}

interface RekeningRef {
  kd_program: string;
  nm_program: string;
  kd_kegiatan: string;
  nm_kegiatan: string;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  paguDpa: number;
  totalSpd: number;
  totalSppLalu: number;
  sisaSpd: number;
}

interface KwitansiLsRef {
  kwitansiId: string;
  nomor: string;
  tanggal: string;
  uraian: string;
  kd_program: string;
  nm_program: string;
  kd_kegiatan: string;
  nm_kegiatan: string;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
  nilai_bersih: number;
  penerimaNama: string | null;
  totalSpd: number;
  totalSppLalu: number;
  sisaSpd: number;
}

export default function SppManagementView({
  jenisSpp,
  title,
  subtitle,
  badgeLabel,
  badgeColor = "bg-rose-100 text-rose-800 border-rose-200",
}: SppManagementViewProps) {
  // Navigation Steps: 1: OPD -> 2: Unit -> 3: SPP List -> 4: SPP Form
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // Scope & Selection
  const [scopeData, setScopeData] = useState<ScopeResponse | null>(null);
  const [loadingScope, setLoadingScope] = useState(true);
  const [selectedOpd, setSelectedOpd] = useState<OpdItem | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<UnitItem | null>(null);
  const [tahunAnggaran, setTahunAnggaran] = useState<number>(2026);

  // Step 1 Search OPD
  const [searchOpd, setSearchOpd] = useState("");
  // Step 2 Search Unit
  const [searchUnit, setSearchUnit] = useState("");

  // Step 3: SPP List
  const [sppList, setSppList] = useState<SppHeaderItem[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [searchSpp, setSearchSpp] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Step 4: SPP Form Data
  const [editingSppId, setEditingSppId] = useState<string | null>(null);
  const [formHeader, setFormHeader] = useState({
    no_spp: "",
    tgl_spp: new Date().toISOString().split("T")[0],
    bulan: new Date().getMonth() + 1,
    keperluan: "",
    no_spd: "",
    tgl_spd: "",
    no_lpj: "",
    nama_penerima: "",
    bank_penerima: "",
    rek_penerima: "",
    npwp_penerima: "",
    bendaharaNama: "",
    bendaharaNip: "",
    kasubagNama: "",
    kasubagNip: "",
    kasubagJabatan: "Kasubag Keuangan",
    pptkNama: "",
    pptkNip: "",
    paKpaNama: "",
    paKpaNip: "",
    status: "DRAFT",
    keterangan: "",
    isLocked: false,
    spmNo: null as string | null,
  });
  const [formRincian, setFormRincian] = useState<SppRincianItem[]>([]);
  const [loadingForm, setLoadingForm] = useState(false);
  const [savingSpp, setSavingSpp] = useState(false);
  const [lpjOptions, setLpjOptions] = useState<any[]>([]);
  const [loadingLpjOptions, setLoadingLpjOptions] = useState(false);

  const isSppGu =
    jenisSpp === "GU" ||
    jenisSpp === "GU_KKPD" ||
    jenisSpp === "GU_NIHIL" ||
    jenisSpp === "TU_NIHIL";
  const isSppLsBarjas = jenisSpp === "LS_BARANG_JASA";

  // Modal Pilih Penerima dari ms_penerima (khusus SPP-LS BARJAS)
  const [showModalPenerimaSpp, setShowModalPenerimaSpp] = useState(false);
  const [msPenerimaList, setMsPenerimaList] = useState<
    {
      id: string;
      nm_penerima: string;
      bank_penerima: string;
      rek_penerima: string;
      npwp?: string | null;
      kd_skpd: string;
      nm_skpd: string;
      kd_unit?: string | null;
      nm_unit?: string | null;
    }[]
  >([]);
  const [loadingMsPenerima, setLoadingMsPenerima] = useState(false);
  const [msPenerimaSearch, setMsPenerimaSearch] = useState("");

  useEffect(() => {
    if (!showModalPenerimaSpp || !selectedOpd?.kd_skpd) return;
    let active = true;
    async function loadMsPenerima() {
      setLoadingMsPenerima(true);
      try {
        const params = new URLSearchParams({
          kd_skpd: selectedOpd!.kd_skpd,
        });
        if (selectedUnit?.kd_unit) {
          params.set("kd_unit", selectedUnit.kd_unit);
        }
        const res = await fetch(
          `/api/penatausahaan/pengajuan/penerima?${params.toString()}`
        );
        const json = await res.json();
        if (active && json.success) {
          setMsPenerimaList(json.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat daftar penerima:", err);
      } finally {
        if (active) setLoadingMsPenerima(false);
      }
    }
    loadMsPenerima();
    return () => {
      active = false;
    };
  }, [showModalPenerimaSpp, selectedOpd, selectedUnit]);

  const filteredMsPenerima = useMemo(() => {
    const q = msPenerimaSearch.trim().toLowerCase();
    if (!q) return msPenerimaList;
    return msPenerimaList.filter(
      (p) =>
        p.nm_penerima.toLowerCase().includes(q) ||
        p.bank_penerima.toLowerCase().includes(q) ||
        p.rek_penerima.toLowerCase().includes(q) ||
        (p.npwp && p.npwp.toLowerCase().includes(q)) ||
        (p.nm_unit && p.nm_unit.toLowerCase().includes(q))
    );
  }, [msPenerimaList, msPenerimaSearch]);

  const handleSelectMsPenerima = (item: (typeof msPenerimaList)[number]) => {
    setFormHeader((prev) => ({
      ...prev,
      nama_penerima: item.nm_penerima,
      bank_penerima: item.bank_penerima,
      rek_penerima: item.rek_penerima,
      npwp_penerima: item.npwp || "",
    }));
    setShowModalPenerimaSpp(false);
  };

  async function loadAvailableLpjForSpp(
    opdId: string,
    includeNoLpj?: string
  ) {
    setLoadingLpjOptions(true);
    try {
      const q = new URLSearchParams();
      q.set("action", "available-lpj");
      q.set("tahun", String(tahunAnggaran));
      q.set("opdId", opdId);
      q.set("jenisSpp", jenisSpp);
      if (selectedUnit?.kd_unit) q.set("kd_unit", selectedUnit.kd_unit);
      if (includeNoLpj) q.set("include_no_lpj", includeNoLpj);
      const res = await fetch(`/api/penatausahaan/spp?${q.toString()}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setLpjOptions(json.data);
      } else {
        setLpjOptions([]);
      }
    } catch {
      setLpjOptions([]);
    } finally {
      setLoadingLpjOptions(false);
    }
  }

  // Rekening Belanja Selector Modal
  const [showRekeningModal, setShowRekeningModal] = useState(false);
  const [loadingRekeningRef, setLoadingRekeningRef] = useState(false);
  const [rekeningRefList, setRekeningRefList] = useState<RekeningRef[]>([]);
  const [kwitansiLsList, setKwitansiLsList] = useState<KwitansiLsRef[]>([]);
  const [searchRekening, setSearchRekening] = useState("");

  // Modal Pilih SPD Terbit
  const [showSpdModal, setShowSpdModal] = useState(false);
  const [loadingSpdList, setLoadingSpdList] = useState(false);
  const [spdTerbitList, setSpdTerbitList] = useState<any[]>([]);
  const [searchSpdModal, setSearchSpdModal] = useState("");
  const [selectedSpdInfo, setSelectedSpdInfo] = useState<{
    no_spd: string;
    totalNilai: number;
    nilaiSpd: number;
    akumulasiSpd: number;
    totalSppKeluar: number;
    sisaSpd: number;
  } | null>(null);

  // Data Petugas Penandatangan per Role OPD
  const [petugasData, setPetugasData] = useState<{
    bendaharaList: { id: string; nama: string; nip: string; jabatan?: string }[];
    kasubagList: { id: string; nama: string; nip: string; jabatan?: string }[];
    pptkList: { id: string; nama: string; nip: string; jabatan?: string }[];
    paKpaList: { id: string; nama: string; nip: string; jabatan?: string }[];
  }>({
    bendaharaList: [],
    kasubagList: [],
    pptkList: [],
    paKpaList: [],
  });
  const [loadingPetugas, setLoadingPetugas] = useState(false);

  // Delete Dialog
  const [deleteTarget, setDeleteTarget] = useState<SppHeaderItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Print Modal
  const [printTarget, setPrintTarget] = useState<any | null>(null);
  const [loadingPrint, setLoadingPrint] = useState(false);

  // Notification Banner
  const [banner, setBanner] = useState<ActionFeedback | null>(null);

  // 1. Load Scope Data (OPD & Unit)
  useEffect(() => {
    async function fetchScope() {
      setLoadingScope(true);
      try {
        const res = await fetch("/api/penatausahaan/spp?scope=true");
        const json = await res.json();
        if (json.success && json.data) {
          setScopeData(json.data);
          // Set tahun login default
          if (json.data.session) {
            // Jika user bukan Lintas OPD dan hanya punya 1 OPD, auto pilih
            if (!json.data.session.isCrossOpd && json.data.opds.length === 1) {
              const defaultOpd = json.data.opds[0];
              setSelectedOpd(defaultOpd);
              // Cek unit kerja user jika ada
              if (json.data.session.unitKerjaId) {
                const defaultUnit = json.data.units.find(
                  (u: UnitItem) => u.id === json.data.session.unitKerjaId
                );
                if (defaultUnit) {
                  setSelectedUnit(defaultUnit);
                  setCurrentStep(3);
                } else {
                  setCurrentStep(3);
                }
              } else {
                // OPD tidak punya unit atau user level OPD
                const opdUnits = json.data.units.filter(
                  (u: UnitItem) => u.opdId === defaultOpd.id
                );
                if (opdUnits.length === 0) {
                  setCurrentStep(3);
                } else {
                  setCurrentStep(2);
                }
              }
            }
          }
        }
      } catch (err: any) {
        console.error("Gagal memuat data scope:", err);
        setBanner({
          type: "error",
          message: "Gagal memuat data perangkat daerah.",
        });
      } finally {
        setLoadingScope(false);
      }
    }
    fetchScope();
  }, []);

  // 2. Load SPP List saat step 3 aktif atau filter berubah
  useEffect(() => {
    if (currentStep === 3 && selectedOpd) {
      loadSppList();
    }
  }, [currentStep, selectedOpd, selectedUnit, filterStatus, tahunAnggaran]);

  async function loadSppList() {
    if (!selectedOpd) return;
    setLoadingList(true);
    try {
      const params = new URLSearchParams({
        tahun: tahunAnggaran.toString(),
        opdId: selectedOpd.id,
        jenisSpp,
      });
      if (selectedUnit) {
        params.append("unitKerjaId", selectedUnit.id);
      }
      if (searchSpp.trim()) {
        params.append("q", searchSpp.trim());
      }
      if (filterStatus && filterStatus !== "ALL") {
        params.append("status", filterStatus);
      }

      const res = await fetch(`/api/penatausahaan/spp?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setSppList(json.data.items || []);
        setCurrentPage(1);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat daftar SPP.",
        });
      }
    } catch (err: any) {
      console.error("Error loadSppList:", err);
      setBanner({
        type: "error",
        message: "Terjadi kesalahan saat memuat daftar SPP.",
      });
    } finally {
      setLoadingList(false);
    }
  }

  // Filtered OPDs di Step 1
  const filteredOpds = useMemo(() => {
    if (!scopeData?.opds) return [];
    if (!searchOpd.trim()) return scopeData.opds;
    const q = searchOpd.toLowerCase();
    return scopeData.opds.filter(
      (o) =>
        o.kd_skpd.toLowerCase().includes(q) ||
        o.nm_skpd.toLowerCase().includes(q) ||
        (o.singkatan && o.singkatan.toLowerCase().includes(q))
    );
  }, [scopeData, searchOpd]);

  // Available Units di Step 2
  const availableUnits = useMemo(() => {
    if (!scopeData?.units || !selectedOpd) return [];
    return scopeData.units.filter((u) => u.opdId === selectedOpd.id);
  }, [scopeData, selectedOpd]);

  // Filtered Sub Units di Step 2
  const filteredSubUnits = useMemo(() => {
    if (!availableUnits) return [];
    if (!searchUnit.trim()) return availableUnits;
    const q = searchUnit.toLowerCase();
    return availableUnits.filter(
      (u) =>
        u.kd_unit.toLowerCase().includes(q) ||
        u.nm_unit.toLowerCase().includes(q)
    );
  }, [availableUnits, searchUnit]);

  // Handler Step Transitions (Samakan dengan alur RKA)
  function handleSelectAndNextOpd(opd: OpdItem) {
    setSelectedOpd(opd);
    setSelectedUnit(null);
    setSearchUnit("");
    setBanner(null);
    setCurrentStep(2);
  }

  function handleSelectAndNextUnit(unit: UnitItem | null) {
    setSelectedUnit(unit);
    setBanner(null);
    setCurrentStep(3);
  }

  // Ambil data Petugas Penandatangan dari OPD terkait
  async function loadPetugasOpd(opdId: string) {
    setLoadingPetugas(true);
    try {
      const res = await fetch(
        `/api/penatausahaan/spp/rekening-referensi?type=petugas&opdId=${opdId}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        setPetugasData({
          bendaharaList: json.data.bendaharaList || [],
          kasubagList: json.data.kasubagList || [],
          pptkList: json.data.pptkList || [],
          paKpaList: json.data.paKpaList || [],
        });
        return json.data;
      }
    } catch (err) {
      console.error("Gagal load petugas OPD:", err);
    } finally {
      setLoadingPetugas(false);
    }
    return null;
  }

  // Tarik data nilai penetapan UP dari tabel tr_penetapan_up
  async function loadPenetapanUpForOpd(opdId: string) {
    try {
      const res = await fetch(
        `/api/penatausahaan/spp/rekening-referensi?type=penetapan-up&tahun=${tahunAnggaran}&opdId=${opdId}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        const nominal =
          jenisSpp === "UP_KKPD"
            ? json.data.nominalKkpd
            : json.data.nominalUp;
        return {
          nominal: Number(nominal) || 0,
          no_sk: json.data.no_sk,
          tgl_sk: json.data.tgl_sk,
          rekeningKas: {
            ...json.data.rekeningKas,
            nilai: Number(nominal) || 0,
          },
        };
      }
    } catch (err) {
      console.error("Gagal load penetapan UP:", err);
    }
    return null;
  }

  // Muat ulang nilai penetapan UP untuk form SPP-UP (kolom program/kegiatan dikosongkan)
  async function handleReloadPenetapanUp() {
    if (!selectedOpd) return;
    const upData = await loadPenetapanUpForOpd(selectedOpd.id);
    if (upData) {
      setFormRincian([
        {
          kd_program: "",
          nm_program: "",
          kd_kegiatan: "",
          nm_kegiatan: "",
          kd_sub_kegiatan: "",
          nm_sub_kegiatan: "",
          kd_rek6: "1.1.01.03.01.0001",
          nm_rek6: "Kas di Bendahara Pengeluaran",
          nilai: upData.nominal,
        },
      ]);
      setBanner({
        type: "success",
        title: "Berhasil",
        message: `Nilai UP berhasil dimuat ulang dari Penetapan UP sebesar ${formatRupiah(
          upData.nominal
        )}. Rekening diset ke 1.1.01.03.01.0001 - Kas di Bendahara Pengeluaran.`,
      });
    }
  }

  // Buka Modal Pilih SPD Terbit
  async function handleOpenSpdModal() {
    if (!selectedOpd) return;
    setShowSpdModal(true);
    setLoadingSpdList(true);
    try {
      const params = new URLSearchParams({
        type: "spd-terbit",
        tahun: tahunAnggaran.toString(),
        kd_skpd: selectedOpd.kd_skpd,
      });
      if (selectedUnit) {
        params.append("kd_unit", selectedUnit.kd_unit);
      }
      if (editingSppId) {
        params.append("excludeSppId", editingSppId);
      }
      const res = await fetch(
        `/api/penatausahaan/spp/rekening-referensi?${params.toString()}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        setSpdTerbitList(json.data || []);
      }
    } catch (err) {
      console.error("Gagal memuat daftar SPD terbit:", err);
    } finally {
      setLoadingSpdList(false);
    }
  }

  function handleSelectSpd(spd: any) {
    setFormHeader((prev) => ({
      ...prev,
      no_spd: spd.no_spd,
      tgl_spd: spd.tgl_spd || prev.tgl_spd,
    }));
    setSelectedSpdInfo({
      no_spd: spd.no_spd,
      totalNilai: Number(spd.totalNilai || spd.nilaiSpd) || 0,
      nilaiSpd: Number(spd.nilaiSpd || spd.totalNilai) || 0,
      akumulasiSpd: Number(spd.akumulasiSpd) || 0,
      totalSppKeluar: Number(spd.totalSppKeluar || spd.usedNilai) || 0,
      sisaSpd:
        Number(spd.sisaSpd !== undefined ? spd.sisaSpd : spd.sisaNilai) || 0,
    });
    setShowSpdModal(false);
  }

  // Handler Masuk Form Baru (Create)
  async function handleCreateNewSpp() {
    if (!selectedOpd) return;

    // Ambil daftar petugas penandatangan OPD terlebih dahulu
    const petugas = await loadPetugasOpd(selectedOpd.id);
    const defaultBendahara = petugas?.bendaharaList?.[0];
    const defaultKasubag = petugas?.kasubagList?.[0];
    const defaultPptk = petugas?.pptkList?.[0];
    const defaultPa = petugas?.paKpaList?.[0];

    // Format nomor SPP: 900/no_urut/kd_unit/SPP/jns_spp/tahun
    // Contoh: 900/00003/5.02.0.00.0.00.03.00/SPP/UP/2026
    let nextSeq = 1;
    try {
      const res = await fetch(
        `/api/penatausahaan/spp/rekening-referensi?type=next-no&tahun=${tahunAnggaran}&kd_skpd=${selectedOpd.kd_skpd}`
      );
      const json = await res.json();
      if (json.success && json.data?.nextSeq) {
        nextSeq = json.data.nextSeq;
      } else {
        let maxSeq = 0;
        for (const spp of sppList) {
          const parts = spp.no_spp.split("/");
          if (parts.length >= 2 && parts[0] === "900") {
            const num = parseInt(parts[1], 10);
            if (!isNaN(num) && num > maxSeq) maxSeq = num;
          }
        }
        nextSeq = maxSeq > 0 ? maxSeq + 1 : sppList.length + 1;
      }
    } catch {
      let maxSeq = 0;
      for (const spp of sppList) {
        const parts = spp.no_spp.split("/");
        if (parts.length >= 2 && parts[0] === "900") {
          const num = parseInt(parts[1], 10);
          if (!isNaN(num) && num > maxSeq) maxSeq = num;
        }
      }
      nextSeq = maxSeq > 0 ? maxSeq + 1 : sppList.length + 1;
    }

    const paddedNoUrut = String(nextSeq).padStart(5, "0");
    const targetUnit = selectedUnit || availableUnits[0] || null;
    const kdUnitTarget = targetUnit?.kd_unit || selectedOpd.kd_skpd;
    const jnsSppCode =
      jenisSpp === "LS_BARANG_JASA" ? "LS-BJ" : jenisSpp.replace(/_/g, "-");
    const autoNo = `900/${paddedNoUrut}/${kdUnitTarget}/SPP/${jnsSppCode}/${tahunAnggaran}`;
    const isAutoUnitRecipient = [
      "UP",
      "UP_KKPD",
      "GU",
      "GU_KKPD",
      "GU_NIHIL",
      "TU",
      "TU_NIHIL",
      "LS_GAJI",
    ].includes(jenisSpp);

    setEditingSppId(null);
    setSelectedSpdInfo(null);
    setFormHeader({
      no_spp: autoNo,
      tgl_spp: new Date().toISOString().split("T")[0],
      bulan: new Date().getMonth() + 1,
      keperluan: `Pembayaran ${title} ${selectedOpd.nm_skpd} Tahun ${tahunAnggaran}`,
      no_spd: "",
      tgl_spd: "",
      no_lpj: "",
      nama_penerima: isAutoUnitRecipient
        ? targetUnit?.nama_penerima ||
          (defaultBendahara?.nama
            ? `Bendahara Pengeluaran (${defaultBendahara.nama})`
            : "Bendahara Pengeluaran " + selectedOpd.nm_skpd)
        : "",
      bank_penerima: isAutoUnitRecipient ? targetUnit?.bank_penerima || "" : "",
      rek_penerima: isAutoUnitRecipient ? targetUnit?.rek_penerima || "" : "",
      npwp_penerima: "",
      bendaharaNama: defaultBendahara?.nama || "",
      bendaharaNip: defaultBendahara?.nip || "",
      kasubagNama: defaultKasubag?.nama || defaultPptk?.nama || "",
      kasubagNip: defaultKasubag?.nip || defaultPptk?.nip || "",
      kasubagJabatan: defaultKasubag?.jabatan || "Kasubag Keuangan",
      pptkNama: defaultPptk?.nama || defaultKasubag?.nama || "",
      pptkNip: defaultPptk?.nip || defaultKasubag?.nip || "",
      paKpaNama: defaultPa?.nama || selectedOpd.kepalaNama || "",
      paKpaNip: defaultPa?.nip || selectedOpd.kepalaNip || "",
      status: "DRAFT",
      keterangan: "",
      isLocked: false,
      spmNo: null,
    });

    // KHUSUS SPP-UP & SPP-UP KKPD: Otomatis tarik nilai UP dari tr_penetapan_up, set rekening 1.1.01.03.01.0001,
    // dan kosongkan program, kegiatan, serta sub kegiatan.
    if (jenisSpp === "UP" || jenisSpp === "UP_KKPD") {
      const upData = await loadPenetapanUpForOpd(selectedOpd.id);
      if (upData) {
        setFormRincian([
          {
            kd_program: "",
            nm_program: "",
            kd_kegiatan: "",
            nm_kegiatan: "",
            kd_sub_kegiatan: "",
            nm_sub_kegiatan: "",
            kd_rek6: "1.1.01.03.01.0001",
            nm_rek6: "Kas di Bendahara Pengeluaran",
            nilai: upData.nominal,
          },
        ]);
        if (upData.nominal <= 0) {
          setBanner({
            type: "error",
            title: "Perhatian",
            message: `Nilai penetapan UP pada OPD ${selectedOpd.nm_skpd} belum diatur pada menu Besaran UP atau masih bernilai Rp 0. Silakan atur di menu Besaran UP atau isi nilai secara manual.`,
          });
        }
      } else {
        setFormRincian([
          {
            kd_program: "",
            nm_program: "",
            kd_kegiatan: "",
            nm_kegiatan: "",
            kd_sub_kegiatan: "",
            nm_sub_kegiatan: "",
            kd_rek6: "1.1.01.03.01.0001",
            nm_rek6: "Kas di Bendahara Pengeluaran",
            nilai: 0,
          },
        ]);
      }
    } else if (jenisSpp === "TU") {
      // KHUSUS SPP-TU: Otomatis pada rekening 1.1.01.03.01.0001 Kas di Bendahara Pengeluaran, nilai input manual
      setFormRincian([
        {
          kd_program: "",
          nm_program: "",
          kd_kegiatan: "",
          nm_kegiatan: "",
          kd_sub_kegiatan: "",
          nm_sub_kegiatan: "",
          kd_rek6: "1.1.01.03.01.0001",
          nm_rek6: "Kas di Bendahara Pengeluaran",
          nilai: 0,
        },
      ]);
    } else if (isSppGu) {
      setFormRincian([]);
      await loadAvailableLpjForSpp(selectedOpd.id);
    } else {
      setFormRincian([]);
    }

    setCurrentStep(4);
  }

  // Handler Masuk Edit Form
  async function handleEditSpp(sppItem: SppHeaderItem) {
    setLoadingForm(true);
    try {
      if (selectedOpd) {
        await loadPetugasOpd(selectedOpd.id);
      }
      const res = await fetch(`/api/penatausahaan/spp/${sppItem.id}`);
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        const petugas = await loadPetugasOpd(d.opdId || selectedOpd?.id || "");
        const defaultKasubag = petugas?.kasubagList?.[0];

        const isLockedDoc = Boolean(d.isLocked || d.status === "TELAH DIBUAT SPM");

        setEditingSppId(d.id);
        setFormHeader({
          no_spp: d.no_spp,
          tgl_spp: d.tgl_spp,
          bulan: d.bulan || 1,
          keperluan: d.keperluan || "",
          no_spd: d.no_spd || "",
          tgl_spd: d.tgl_spd || "",
          no_lpj: d.no_lpj || "",
          nama_penerima:
            d.nama_penerima ||
            (["UP", "UP_KKPD", "GU", "GU_KKPD", "TU", "LS_GAJI"].includes(
              d.jenis_spp
            )
              ? (
                  availableUnits.find(
                    (u) =>
                      (d.unitKerjaId && u.id === d.unitKerjaId) ||
                      (d.kd_unit && u.kd_unit === d.kd_unit)
                  ) || availableUnits[0]
                )?.nama_penerima || ""
              : ""),
          bank_penerima:
            d.bank_penerima ||
            (["UP", "UP_KKPD", "GU", "GU_KKPD", "TU", "LS_GAJI"].includes(
              d.jenis_spp
            )
              ? (
                  availableUnits.find(
                    (u) =>
                      (d.unitKerjaId && u.id === d.unitKerjaId) ||
                      (d.kd_unit && u.kd_unit === d.kd_unit)
                  ) || availableUnits[0]
                )?.bank_penerima || ""
              : ""),
          rek_penerima:
            d.rek_penerima ||
            (["UP", "UP_KKPD", "GU", "GU_KKPD", "TU", "LS_GAJI"].includes(
              d.jenis_spp
            )
              ? (
                  availableUnits.find(
                    (u) =>
                      (d.unitKerjaId && u.id === d.unitKerjaId) ||
                      (d.kd_unit && u.kd_unit === d.kd_unit)
                  ) || availableUnits[0]
                )?.rek_penerima || ""
              : ""),
          npwp_penerima: d.npwp_penerima || "",
          bendaharaNama: d.bendaharaNama || "",
          bendaharaNip: d.bendaharaNip || "",
          kasubagNama: d.kasubagNama || defaultKasubag?.nama || "",
          kasubagNip: d.kasubagNip || defaultKasubag?.nip || "",
          kasubagJabatan: d.kasubagJabatan || defaultKasubag?.jabatan || "Kasubag Keuangan",
          pptkNama: d.pptkNama || "",
          pptkNip: d.pptkNip || "",
          paKpaNama: d.paKpaNama || "",
          paKpaNip: d.paKpaNip || "",
          status: d.status || "DRAFT",
          keterangan: d.keterangan || "",
          isLocked: isLockedDoc,
          spmNo: d.spmNo || null,
        });
        setFormRincian(
          (d.rincian || []).map((r: any) => ({
            id: r.id,
            kd_program: r.kd_program,
            nm_program: r.nm_program,
            kd_kegiatan: r.kd_kegiatan,
            nm_kegiatan: r.nm_kegiatan,
            kd_sub_kegiatan: r.kd_sub_kegiatan,
            nm_sub_kegiatan: r.nm_sub_kegiatan,
            kd_rek6: r.kd_rek6,
            nm_rek6: r.nm_rek6,
            nilai: Number(r.nilai) || 0,
            sumberDana: r.sumberDana,
          }))
        );

        if (
          d.jenis_spp === "GU" ||
          d.jenis_spp === "GU_KKPD" ||
          d.jenis_spp === "GU_NIHIL" ||
          d.jenis_spp === "TU_NIHIL"
        ) {
          const targetOpdId = d.opdId || selectedOpd?.id;
          if (targetOpdId) {
            await loadAvailableLpjForSpp(targetOpdId, d.no_lpj || undefined);
          }
        }

        // Jika SPP-TU belum memiliki rincian, set otomatis ke 1.1.01.03.01.0001 Kas di Bendahara Pengeluaran
        if (d.jenis_spp === "TU" && (!d.rincian || d.rincian.length === 0)) {
          setFormRincian([
            {
              kd_program: "",
              nm_program: "",
              kd_kegiatan: "",
              nm_kegiatan: "",
              kd_sub_kegiatan: "",
              nm_sub_kegiatan: "",
              kd_rek6: "1.1.01.03.01.0001",
              nm_rek6: "Kas di Bendahara Pengeluaran",
              nilai: Number(d.nilai) || 0,
            },
          ]);
        }

        // Muat info pagu SPD jika dokumen SPP memiliki nomor SPD
        if (d.no_spd && selectedOpd) {
          try {
            const params = new URLSearchParams({
              type: "spd-terbit",
              tahun: tahunAnggaran.toString(),
              kd_skpd: selectedOpd.kd_skpd,
              excludeSppId: d.id,
            });
            if (selectedUnit) params.append("kd_unit", selectedUnit.kd_unit);
            const spdRes = await fetch(
              `/api/penatausahaan/spp/rekening-referensi?${params.toString()}`
            );
            const spdJson = await spdRes.json();
            if (spdJson.success && Array.isArray(spdJson.data)) {
              const match = spdJson.data.find(
                (s: any) => s.no_spd === d.no_spd
              );
              if (match) {
                setSelectedSpdInfo({
                  no_spd: match.no_spd,
                  totalNilai: Number(match.totalNilai || match.nilaiSpd) || 0,
                  nilaiSpd: Number(match.nilaiSpd || match.totalNilai) || 0,
                  akumulasiSpd: Number(match.akumulasiSpd) || 0,
                  totalSppKeluar:
                    Number(match.totalSppKeluar || match.usedNilai) || 0,
                  sisaSpd:
                    Number(
                      match.sisaSpd !== undefined
                        ? match.sisaSpd
                        : match.sisaNilai
                    ) || 0,
                });
              }
            }
          } catch (e) {
            console.error("Gagal load info SPD terpasang:", e);
          }
        } else {
          setSelectedSpdInfo(null);
        }

        // Muat referensi sisa SPD per rekening saat edit SPP
        if (
          selectedOpd &&
          !isSppGu &&
          jenisSpp !== "UP" &&
          jenisSpp !== "UP_KKPD" &&
          jenisSpp !== "TU"
        ) {
          try {
            const refParams = new URLSearchParams({
              tahun: tahunAnggaran.toString(),
              kd_skpd: selectedOpd.kd_skpd,
              excludeSppId: d.id,
            });
            if (selectedUnit) refParams.append("kd_unit", selectedUnit.kd_unit);
            const refRes = await fetch(
              `/api/penatausahaan/spp/rekening-referensi?${refParams.toString()}`
            );
            const refJson = await refRes.json();
            if (refJson.success && Array.isArray(refJson.data)) {
              setRekeningRefList(refJson.data);
            }
          } catch (e) {
            console.error("Gagal load referensi rekening:", e);
          }
        }

        setCurrentStep(4);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal mengambil detail SPP.",
        });
      }
    } catch (err: any) {
      console.error("Error getSppDetail:", err);
      setBanner({
        type: "error",
        message: "Terjadi kesalahan saat memuat detail dokumen SPP.",
      });
    } finally {
      setLoadingForm(false);
    }
  }

  // Load Rekening Referensi DPA + Kontrol SPD
  async function handleOpenRekeningSelector() {
    if (!selectedOpd) return;
    setShowRekeningModal(true);
    setLoadingRekeningRef(true);
    try {
      const params = new URLSearchParams({
        tahun: tahunAnggaran.toString(),
        kd_skpd: selectedOpd.kd_skpd,
      });
      if (jenisSpp === "LS_BARANG_JASA") {
        params.append("type", "kwitansi-ls");
      }
      if (selectedUnit) {
        params.append("kd_unit", selectedUnit.kd_unit);
      }
      if (editingSppId) {
        params.append("excludeSppId", editingSppId);
      }
      const res = await fetch(
        `/api/penatausahaan/spp/rekening-referensi?${params.toString()}`
      );
      const json = await res.json();
      if (json.success && json.data) {
        if (jenisSpp === "LS_BARANG_JASA") {
          setKwitansiLsList(json.data);
        } else {
          const list =
            jenisSpp === "LS_GAJI"
              ? json.data.filter((r: RekeningRef) =>
                  String(r.kd_rek6 || "").trim().startsWith("5.1.01")
                )
              : json.data;
          setRekeningRefList(list);
        }
      }
    } catch (err: any) {
      console.error("Error getRekeningReferensi:", err);
    } finally {
      setLoadingRekeningRef(false);
    }
  }

  // Tambahkan Rekening ke Form Rincian
  function handleSelectRekening(ref: RekeningRef) {
    // Cek apakah sudah ada di tabel rincian
    const exists = formRincian.some(
      (r) =>
        r.kd_sub_kegiatan === ref.kd_sub_kegiatan && r.kd_rek6 === ref.kd_rek6
    );
    if (exists) {
      setBanner({
        type: "error",
        title: "Perhatian",
        message: `Rekening [${ref.kd_rek6}] ${ref.nm_rek6} sudah ada di daftar rincian.`,
      });
      return;
    }

    setFormRincian((prev) => [
      ...prev,
      {
        kd_program: ref.kd_program,
        nm_program: ref.nm_program,
        kd_kegiatan: ref.kd_kegiatan,
        nm_kegiatan: ref.nm_kegiatan,
        kd_sub_kegiatan: ref.kd_sub_kegiatan,
        nm_sub_kegiatan: ref.nm_sub_kegiatan,
        kd_rek6: ref.kd_rek6,
        nm_rek6: ref.nm_rek6,
        nilai: ref.sisaSpd > 0 ? ref.sisaSpd : 0,
        sisaSpd: ref.sisaSpd,
      },
    ]);
    setShowRekeningModal(false);
  }

  function handleSelectKwitansiLs(k: KwitansiLsRef) {
    const exists = formRincian.some(
      (r) =>
        r.kd_sub_kegiatan === k.kd_sub_kegiatan && r.kd_rek6 === k.kd_rek6
    );
    if (exists) {
      setBanner({
        type: "error",
        title: "Perhatian",
        message: `Rekening [${k.kd_rek6}] ${k.nm_rek6} pada sub kegiatan tersebut sudah ada di daftar rincian.`,
      });
      return;
    }

    setFormRincian((prev) => [
      ...prev,
      {
        kd_program: k.kd_program,
        nm_program: k.nm_program,
        kd_kegiatan: k.kd_kegiatan,
        nm_kegiatan: k.nm_kegiatan,
        kd_sub_kegiatan: k.kd_sub_kegiatan,
        nm_sub_kegiatan: k.nm_sub_kegiatan,
        kd_rek6: k.kd_rek6,
        nm_rek6: k.nm_rek6,
        nilai: k.nilai,
        sisaSpd: k.sisaSpd,
        kwitansiId: k.kwitansiId,
      },
    ]);
    if (!formHeader.keperluan.trim() && k.uraian) {
      setFormHeader((prev) => ({ ...prev, keperluan: k.uraian }));
    }
    setShowRekeningModal(false);
  }

  function getRowSisaSpd(item: SppRincianItem): number | undefined {
    if (typeof item.sisaSpd === "number") return item.sisaSpd;
    const match = rekeningRefList.find(
      (r) =>
        r.kd_sub_kegiatan === item.kd_sub_kegiatan && r.kd_rek6 === item.kd_rek6
    );
    return match ? match.sisaSpd : undefined;
  }

  // Ubah nilai rincian rekening
  function handleChangeRincianNilai(index: number, val: number) {
    setFormRincian((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], nilai: val };
      return next;
    });
  }

  // Hapus baris rincian
  function handleRemoveRincian(index: number) {
    setFormRincian((prev) => prev.filter((_, i) => i !== index));
  }

  // Total Nilai SPP yang sedang di-input
  const totalFormNilai = useMemo(() => {
    return formRincian.reduce(
      (acc, curr) => acc + (Number(curr.nilai) || 0),
      0
    );
  }, [formRincian]);

  // Validasi apakah nilai SPP melebihi sisa SPD yang tersedia
  const isOverSpdLimit = useMemo(() => {
    if (!formHeader.no_spd?.trim() || !selectedSpdInfo) return false;
    return totalFormNilai > selectedSpdInfo.sisaSpd;
  }, [formHeader.no_spd, selectedSpdInfo, totalFormNilai]);

  // Validasi per rincian rekening belanja agar tidak melebihi sisa SPD masing-masing rekening
  const overSpdRincianItem = useMemo(() => {
    if (
      isSppGu ||
      jenisSpp === "UP" ||
      jenisSpp === "UP_KKPD" ||
      jenisSpp === "TU"
    ) {
      return null;
    }
    return (
      formRincian.find((item) => {
        const sisa = getRowSisaSpd(item);
        return typeof sisa === "number" && Number(item.nilai || 0) > sisa;
      }) || null
    );
  }, [formRincian, rekeningRefList, isSppGu, jenisSpp]);

  const isAnyRincianOverSpd = Boolean(overSpdRincianItem);

  // Simpan Dokumen SPP (Draft / Ajukan)
  async function handleSaveSpp(statusTarget: "DRAFT" | "DIAJUKAN") {
    if (!selectedOpd) return;

    if (formHeader.isLocked) {
      setBanner({
        type: "error",
        title: "Dokumen Terkunci",
        message:
          "Dokumen SPP ini telah diterbitkan Surat Perintah Membayar (SPM). Data telah dikunci dan tidak dapat diubah.",
      });
      return;
    }

    if (!formHeader.no_spp.trim()) {
      setBanner({ type: "error", message: "Nomor SPP wajib diisi." });
      return;
    }
    if (!formHeader.tgl_spp) {
      setBanner({ type: "error", message: "Tanggal SPP wajib diisi." });
      return;
    }
    if (!formHeader.keperluan.trim()) {
      setBanner({
        type: "error",
        message: "Uraian keperluan pembayaran wajib diisi.",
      });
      return;
    }
    if (formRincian.length === 0) {
      setBanner({
        type: "error",
        message:
          "Rincian rekening belanja wajib ditambahkan minimal 1 rekening.",
      });
      return;
    }

    // Validasi nilai belanja
    const invalidNilai = formRincian.some(
      (r) => Number(r.nilai) <= 0 || isNaN(Number(r.nilai))
    );
    if (invalidNilai) {
      setBanner({
        type: "error",
        message: "Setiap rekening belanja harus memiliki nilai lebih dari 0.",
      });
      return;
    }

    // Validasi per rincian rekening belanja agar tidak melebihi sisa SPD rekening tersebut
    if (overSpdRincianItem) {
      const sisaRek = getRowSisaSpd(overSpdRincianItem) ?? 0;
      setBanner({
        type: "error",
        title: "Nilai Rincian Melebihi Sisa SPD",
        message: `Nilai rekening [${overSpdRincianItem.kd_rek6}] ${overSpdRincianItem.nm_rek6} (${formatRupiah(
          Number(overSpdRincianItem.nilai || 0)
        )}) melebihi sisa SPD rekening yang tersedia (${formatRupiah(
          sisaRek
        )}). Silakan sesuaikan nilai rincian.`,
      });
      return;
    }

    // Validasi batas sisa SPD jika no_spd disertakan
    if (
      formHeader.no_spd.trim() &&
      selectedSpdInfo &&
      totalFormNilai > selectedSpdInfo.sisaSpd
    ) {
      setBanner({
        type: "error",
        title: "Pembuatan SPP Tidak Dapat Dilanjutkan",
        message: `Nilai SPP (${formatRupiah(
          totalFormNilai
        )}) melebihi sisa dana SPD ${formHeader.no_spd.trim()} yang tersedia (${formatRupiah(
          selectedSpdInfo.sisaSpd
        )}). Akumulasi seluruh SPD s.d. nomor ini adalah ${formatRupiah(
          selectedSpdInfo.akumulasiSpd
        )} dikurangi total seluruh SPP keluar sebesar ${formatRupiah(
          selectedSpdInfo.totalSppKeluar
        )}. Pembuatan SPP tidak dapat dilanjutkan. Silakan sesuaikan rincian belanja.`,
      });
      return;
    }

    setSavingSpp(true);
    try {
      const payload = {
        id: editingSppId || undefined,
        tahunAnggaran,
        no_spp: formHeader.no_spp.trim(),
        tgl_spp: formHeader.tgl_spp,
        opdId: selectedOpd.id,
        unitKerjaId: selectedUnit?.id || null,
        jenis_spp: jenisSpp,
        bulan: Number(formHeader.bulan) || null,
        keperluan: formHeader.keperluan.trim(),
        no_spd: formHeader.no_spd.trim() || null,
        tgl_spd: formHeader.tgl_spd || null,
        no_lpj: formHeader.no_lpj?.trim() || null,
        nama_penerima: formHeader.nama_penerima.trim() || null,
        bank_penerima: formHeader.bank_penerima.trim() || null,
        rek_penerima: formHeader.rek_penerima.trim() || null,
        npwp_penerima: formHeader.npwp_penerima.trim() || null,
        bendaharaNama: formHeader.bendaharaNama.trim() || null,
        bendaharaNip: formHeader.bendaharaNip.trim() || null,
        kasubagNama: formHeader.kasubagNama.trim() || null,
        kasubagNip: formHeader.kasubagNip.trim() || null,
        kasubagJabatan: formHeader.kasubagJabatan.trim() || null,
        pptkNama: formHeader.pptkNama.trim() || formHeader.kasubagNama.trim() || null,
        pptkNip: formHeader.pptkNip.trim() || formHeader.kasubagNip.trim() || null,
        paKpaNama: formHeader.paKpaNama.trim() || null,
        paKpaNip: formHeader.paKpaNip.trim() || null,
        status: statusTarget,
        keterangan: formHeader.keterangan.trim() || null,
        rincian: formRincian,
      };

      const res = await fetch("/api/penatausahaan/spp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: `Dokumen SPP berhasil disimpan dengan status ${statusTarget}.`,
        });
        setCurrentStep(3);
        loadSppList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal menyimpan dokumen SPP.",
        });
      }
    } catch (err: any) {
      console.error("Error saveSpp:", err);
      setBanner({
        type: "error",
        message: "Terjadi kesalahan saat menyimpan dokumen SPP.",
      });
    } finally {
      setSavingSpp(false);
    }
  }

  // Hapus SPP
  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/penatausahaan/spp/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setBanner({
          type: "success",
          message: `Dokumen SPP No. ${deleteTarget.no_spp} berhasil dihapus.`,
        });
        setDeleteTarget(null);
        loadSppList();
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal menghapus dokumen SPP.",
        });
      }
    } catch (err: any) {
      console.error("Error deleteSpp:", err);
      setBanner({
        type: "error",
        message: "Terjadi kesalahan saat menghapus dokumen SPP.",
      });
    } finally {
      setDeleting(false);
    }
  }

  // Cetak Dokumen SPP (Load Detail + Open Print Modal)
  async function handleOpenPrintModal(sppItem: SppHeaderItem) {
    setLoadingPrint(true);
    try {
      const res = await fetch(`/api/penatausahaan/spp/${sppItem.id}`);
      const json = await res.json();
      if (json.success && json.data) {
        setPrintTarget(json.data);
      } else {
        setBanner({
          type: "error",
          message: json.error || "Gagal memuat format cetak SPP.",
        });
      }
    } catch (err: any) {
      console.error("Error open print modal:", err);
    } finally {
      setLoadingPrint(false);
    }
  }

  // Filter Rekening Modal List
  const filteredRekeningRef = useMemo(() => {
    const baseList =
      jenisSpp === "LS_GAJI"
        ? rekeningRefList.filter((r) =>
            String(r.kd_rek6 || "").trim().startsWith("5.1.01")
          )
        : rekeningRefList;
    if (!searchRekening.trim()) return baseList;
    const q = searchRekening.toLowerCase();
    return baseList.filter(
      (r) =>
        r.kd_sub_kegiatan.toLowerCase().includes(q) ||
        r.nm_sub_kegiatan.toLowerCase().includes(q) ||
        r.kd_rek6.toLowerCase().includes(q) ||
        r.nm_rek6.toLowerCase().includes(q)
    );
  }, [rekeningRefList, searchRekening, jenisSpp]);

  const filteredKwitansiLs = useMemo(() => {
    if (!searchRekening.trim()) return kwitansiLsList;
    const q = searchRekening.toLowerCase();
    return kwitansiLsList.filter(
      (k) =>
        k.nomor.toLowerCase().includes(q) ||
        k.uraian.toLowerCase().includes(q) ||
        k.kd_sub_kegiatan.toLowerCase().includes(q) ||
        k.nm_sub_kegiatan.toLowerCase().includes(q) ||
        k.kd_rek6.toLowerCase().includes(q) ||
        k.nm_rek6.toLowerCase().includes(q) ||
        (k.penerimaNama && k.penerimaNama.toLowerCase().includes(q))
    );
  }, [kwitansiLsList, searchRekening]);

  // Filter SPD Terbit Modal List
  const filteredSpdTerbit = useMemo(() => {
    if (!searchSpdModal.trim()) return spdTerbitList;
    const q = searchSpdModal.toLowerCase();
    return spdTerbitList.filter(
      (s) =>
        s.no_spd.toLowerCase().includes(q) ||
        (s.keterangan && s.keterangan.toLowerCase().includes(q)) ||
        (s.periode && s.periode.toLowerCase().includes(q))
    );
  }, [spdTerbitList, searchSpdModal]);

  // Pagination di Step 3
  const totalPagesSpp = Math.max(1, Math.ceil(sppList.length / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPagesSpp);

  const paginatedSpp = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sppList.slice(start, start + pageSize);
  }, [sppList, safeCurrentPage, pageSize]);

  const totalNilaiSpp = useMemo(() => {
    return sppList.reduce((acc, curr) => acc + (Number(curr.nilai) || 0), 0);
  }, [sppList]);

  return (
    <div className="space-y-6">
      {/* Action Banner Notification */}
      <ActionBanner feedback={banner} onDismiss={() => setBanner(null)} />

      {/* Header Halaman Utama */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border ${badgeColor}`}
              >
                {badgeLabel}
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Tahun Anggaran {tahunAnggaran}
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              {title}
            </h1>
            <p className="text-xs text-slate-500">{subtitle}</p>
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
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="ml-2 px-2.5 py-1 text-[10px] font-bold text-[#88131A] hover:bg-red-50 rounded-lg border border-red-200 transition-colors"
              >
                Ganti
              </button>
            </div>
          )}
        </div>

        {/* Stepper Progress Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
          {[
            { step: 1, label: "1. Pilih OPD", icon: Building2 },
            { step: 2, label: "2. Pilih Unit", icon: GitBranch },
            { step: 3, label: `3. Daftar ${badgeLabel}`, icon: FileText },
            { step: 4, label: "4. Pengisian SPP", icon: DollarSign },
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
                  <div className="text-[11px] font-extrabold truncate">
                    {s.label}
                  </div>
                  <div className="text-[10px] opacity-80 truncate">
                    {s.step === 1 &&
                      (selectedOpd ? selectedOpd.kd_skpd : "Belum dipilih")}
                    {s.step === 2 &&
                      (selectedUnit ? selectedUnit.kd_unit : "Seluruh Unit")}
                    {s.step === 3 && `${sppList.length} Dokumen`}
                    {s.step === 4 &&
                      (formHeader.no_spp ? formHeader.no_spp : "Formulir SPP")}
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
                  <div className="col-span-2 py-8 text-center text-xs text-slate-500">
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

                        {/* Tombol Next diletakkan langsung pada kolom / card OPD */}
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
                OPD Induk: <strong className="text-[#88131A]">{selectedOpd?.kd_skpd} - {selectedOpd?.nm_skpd}</strong>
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
            {/* Fitur Pencarian Sub Unit */}
            {availableUnits.length > 0 && (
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
                    Perangkat Daerah ini ({selectedOpd?.nm_skpd}) tidak memiliki Sub Unit (Puskesmas/Kelurahan). Seluruh anggaran dikelola langsung oleh Unit Induk SKPD.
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
            ) : filteredSubUnits.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Tidak ada Sub Unit yang sesuai dengan pencarian &quot;{searchUnit}&quot;.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-1 gap-3 max-h-[460px] overflow-y-auto p-1">
                {filteredSubUnits.map((unit) => {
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

                      {/* Tombol Next diletakkan langsung pada kolom / card Sub Unit */}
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
                <span>Kembali</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAHAP 3: DAFTAR DOKUMEN SPP                                    */}
      {/* ============================================================== */}
      {currentStep === 3 && selectedOpd && (
        <div className="space-y-4 animate-in fade-in">
          {/* Top Bar Summary & Actions */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#88131A]" />
                  <span>Daftar Dokumen {title}</span>
                </h2>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCreateNewSpp}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Buat {badgeLabel} Baru
                </button>
              </div>
            </div>

            {/* Statistik Ringkas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="text-[11px] font-medium text-slate-500">
                  Total Dokumen SPP
                </div>
                <div className="text-lg font-black text-slate-900 mt-1">
                  {sppList.length}{" "}
                  <span className="text-xs font-semibold text-slate-400">
                    Berkas
                  </span>
                </div>
              </div>

              <div className="p-3.5 bg-red-50/40 rounded-xl border border-red-200/60">
                <div className="text-[11px] font-medium text-[#88131A]">
                  Total Nilai SPP Terbit
                </div>
                <div className="text-lg font-black text-[#88131A] mt-1">
                  {formatRupiah(totalNilaiSpp)}
                </div>
              </div>

              <div className="p-3.5 bg-emerald-50/40 rounded-xl border border-emerald-200/60">
                <div className="text-[11px] font-medium text-emerald-800">
                  SPP Terverifikasi / Diajukan
                </div>
                <div className="text-lg font-black text-emerald-900 mt-1">
                  {
                    sppList.filter(
                      (s) =>
                        s.status === "DIAJUKAN" || s.status === "DIVERIFIKASI"
                    ).length
                  }{" "}
                  <span className="text-xs font-semibold text-emerald-700">
                    / {sppList.length} Dokumen
                  </span>
                </div>
              </div>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">
                  Status:
                </span>
                {["ALL", "DRAFT", "DIAJUKAN", "TELAH DIBUAT SPM", "DIVERIFIKASI"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFilterStatus(st)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${filterStatus === st
                      ? "bg-[#5E0E14] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                  >
                    {st === "ALL"
                      ? "Semua"
                      : st === "TELAH DIBUAT SPM"
                        ? "Telah SPM"
                        : st}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nomor, keperluan, penerima..."
                  value={searchSpp}
                  onChange={(e) => setSearchSpp(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadSppList()}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>
            </div>
          </div>

          {/* Tabel Dokumen SPP */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {loadingList ? (
              <div className="py-20 text-center text-xs text-slate-400">
                Memuat data dokumen SPP...
              </div>
            ) : sppList.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <div className="text-sm font-bold text-slate-700">
                  Belum ada dokumen {badgeLabel}
                </div>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Silakan klik tombol "Buat {badgeLabel} Baru" di atas untuk
                  membuat usulan pembayaran.
                </p>
                <button
                  type="button"
                  onClick={handleCreateNewSpp}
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
                      <th className="py-3.5 px-4">Nomor</th>
                      <th className="py-3.5 px-4">Tanggal SPP</th>
                      <th className="py-3.5 px-4">Keperluan Pembayaran</th>
                      <th className="py-3.5 px-4">Penerima & Rekening</th>
                      <th className="py-3.5 px-4 text-right">Nilai SPP (Rp)</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-4 text-center w-36">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedSpp.map((item, index) => {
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
                              {item.no_spp}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span>{item.tgl_spp}</span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-slate-800 line-clamp-2 max-w-md font-medium">
                              {item.keperluan}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {item.rekeningCount} Rekening Belanja
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-800">
                              {item.nama_penerima || "-"}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {item.bank_penerima
                                ? `${item.bank_penerima} - ${item.rek_penerima || "-"
                                }`
                                : "-"}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-black font-mono text-slate-900 text-sm">
                            {formatRupiah(item.nilai)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex flex-col items-center gap-0.5">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${item.status === "TELAH DIBUAT SPM" || item.isLocked
                                  ? "bg-purple-100 text-purple-800 border border-purple-200"
                                  : item.status === "DIVERIFIKASI"
                                    ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                                    : item.status === "DIAJUKAN"
                                      ? "bg-sky-100 text-sky-800 border border-sky-200"
                                      : "bg-slate-100 text-slate-700 border border-slate-200"
                                  }`}
                              >
                                {item.status === "TELAH DIBUAT SPM" || item.isLocked
                                  ? "TELAH DIBUAT SPM"
                                  : item.status}
                              </span>
                              {item.spmNo && (
                                <span
                                  className="text-[10px] font-mono text-purple-700 font-bold"
                                  title={`Nomor SPM: ${item.spmNo}`}
                                >
                                  {item.spmNo}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {/* Preview / Cetak */}
                              <button
                                type="button"
                                title="Cetak SPP"
                                onClick={() => handleOpenPrintModal(item)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                <Printer className="w-4 h-4" />
                              </button>

                              {/* Edit / Lihat Detail */}
                              {item.isLocked || item.status === "TELAH DIBUAT SPM" ? (
                                <button
                                  type="button"
                                  title="Lihat Dokumen SPP (Telah Dibuat SPM - Terkunci)"
                                  onClick={() => handleEditSpp(item)}
                                  className="p-1.5 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  title="Edit Dokumen SPP"
                                  onClick={() => handleEditSpp(item)}
                                  className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                              )}

                              {/* Hapus */}
                              <button
                                type="button"
                                title={
                                  item.isLocked || item.status === "TELAH DIBUAT SPM"
                                    ? "Tidak dapat dihapus karena telah diterbitkan SPM"
                                    : item.status === "DIVERIFIKASI"
                                      ? "Tidak dapat dihapus karena telah diverifikasi"
                                      : "Hapus Dokumen SPP"
                                }
                                disabled={Boolean(
                                  item.isLocked ||
                                  item.status === "TELAH DIBUAT SPM" ||
                                  item.status === "DIVERIFIKASI"
                                )}
                                onClick={() => setDeleteTarget(item)}
                                className={`p-1.5 rounded-lg transition-colors ${item.isLocked ||
                                  item.status === "TELAH DIBUAT SPM" ||
                                  item.status === "DIVERIFIKASI"
                                  ? "text-slate-300 cursor-not-allowed"
                                  : "text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                                  }`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Bar */}
            {sppList.length > 0 && (
              <PaginationBar
                page={safeCurrentPage}
                totalPages={totalPagesSpp}
                total={sppList.length}
                limit={pageSize}
                onPageChange={(p) => setCurrentPage(p)}
                onLimitChange={(l) => {
                  setPageSize(l);
                  setCurrentPage(1);
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* TAHAP 4: PENGISIAN / EDIT FORM SPP (HEADER & RINCIAN)          */}
      {/* ============================================================== */}
      {currentStep === 4 && selectedOpd && (
        <div className="space-y-6 animate-in fade-in">
          {/* Header Bar Form */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-[#88131A]" />
                  <span>
                    {editingSppId ? "Ubah Dokumen" : "Formulir Pembuatan"}{" "}
                    {title}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  SKPD: [{selectedOpd.kd_skpd}] {selectedOpd.nm_skpd}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {editingSppId && (
                  <button
                    type="button"
                    onClick={() => handleOpenPrintModal({ id: editingSppId } as any)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#88131A] bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl transition-colors cursor-pointer w-fit"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak SPP Ini
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer w-fit"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Daftar SPP
                </button>
              </div>
            </div>

            {/* Banner Dokumen Terkunci Jika Telah Diterbitkan SPM */}
            {formHeader.isLocked && (
              <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl flex items-start gap-3 text-purple-900 animate-in fade-in">
                <ShieldCheck className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-purple-950 flex flex-wrap items-center gap-2">
                    <span>DOKUMEN TERKUNCI — TELAH DITERBITKAN SPM</span>
                    {formHeader.spmNo && (
                      <span className="font-mono bg-purple-200/80 px-2 py-0.5 rounded text-[11px] text-purple-950">
                        No. SPM: {formHeader.spmNo}
                      </span>
                    )}
                  </div>
                  <p className="text-purple-800 leading-relaxed">
                    Dokumen SPP ini dalam mode lihat (Read-Only) dan tidak dapat diubah atau dihapus karena telah diterbitkan Surat Perintah Membayar (SPM).
                    Jika ingin melakukan perbaikan data SPP, silakan hapus terlebih dahulu dokumen SPM terkait pada sub menu SPM.
                  </p>
                </div>
              </div>
            )}

            {/* Form Fields: Header SPP */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor SPP <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formHeader.no_spp}
                  onChange={(e) =>
                    setFormHeader({ ...formHeader, no_spp: e.target.value })
                  }
                  placeholder="Contoh: 00001/SPP-UP/1.01.01/2026"
                  className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal SPP <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={formHeader.tgl_spp}
                  onChange={(e) =>
                    setFormHeader({ ...formHeader, tgl_spp: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Bulan Anggaran
                </label>
                <select
                  value={formHeader.bulan}
                  onChange={(e) =>
                    setFormHeader({
                      ...formHeader,
                      bulan: Number(e.target.value),
                    })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                >
                  {[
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
                  ].map((bln, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      Bulan {idx + 1} - {bln}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Uraian / Keperluan Pembayaran{" "}
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={formHeader.keperluan}
                  onChange={(e) =>
                    setFormHeader({ ...formHeader, keperluan: e.target.value })
                  }
                  placeholder="Tuliskan uraian keperluan pembayaran secara jelas dan lengkap..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>

              {/* Card Data SPD */}
              <div className="md:col-span-3 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/60 to-white p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-blue-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900">
                        Data Surat Penyediaan Dana (SPD)
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Pilih nomor SPD terbit sebagai dasar pengajuan dan kontrol pagu dana
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleOpenSpdModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer shadow-xs"
                    title="Buka dialog pilih SPD terbit"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>Pilih SPD</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nomor SPD
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={formHeader.no_spd}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormHeader({ ...formHeader, no_spd: val });
                          if (!val.trim()) {
                            setSelectedSpdInfo(null);
                          }
                        }}
                        placeholder="Pilih nomor SPD dari daftar terbit..."
                        className="w-full px-3 py-2 text-xs font-mono font-bold bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tanggal SPD
                    </label>
                    <input
                      type="date"
                      value={formHeader.tgl_spd}
                      onChange={(e) =>
                        setFormHeader({ ...formHeader, tgl_spd: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                    />
                  </div>
                </div>

                {/* Box Informasi Akumulasi Pagu dan Sisa SPD Terpilih */}
                {formHeader.no_spd && selectedSpdInfo && (
                  <div className="p-4 rounded-xl border border-blue-200 bg-white/90 space-y-2.5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#88131A]" />
                        <span>
                          Penyediaan Dana (SPD):{" "}
                          <strong className="font-mono text-[#88131A]">
                            {selectedSpdInfo.no_spd}
                          </strong>
                        </span>
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="text-slate-600">
                          Nilai SPD Ini:{" "}
                          <strong className="font-mono text-slate-900">
                            {formatRupiah(selectedSpdInfo.totalNilai)}
                          </strong>
                        </span>
                        <span className="text-slate-600">
                          Akumulasi SPD (Awal s.d. Ini):{" "}
                          <strong className="font-mono text-blue-900 font-bold">
                            {formatRupiah(selectedSpdInfo.akumulasiSpd)}
                          </strong>
                        </span>
                        <span className="text-slate-600">
                          Seluruh SPP Keluar:{" "}
                          <strong className="font-mono text-slate-900">
                            {formatRupiah(selectedSpdInfo.totalSppKeluar)}
                          </strong>
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5 ${selectedSpdInfo.sisaSpd <= 0
                            ? "bg-red-100 text-red-800 border border-red-200"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            }`}
                        >
                          <span>Sisa Nilai SPD:</span>
                          <strong className="font-mono">
                            {formatRupiah(selectedSpdInfo.sisaSpd)}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {totalFormNilai > selectedSpdInfo.sisaSpd && (
                      <div className="p-3 rounded-lg bg-red-100 border border-red-300 text-red-900 text-xs flex items-center gap-2.5 animate-in fade-in">
                        <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                        <div>
                          <div className="font-black text-red-950">
                            Peringatan: Nilai SPP Melebihi Sisa SPD!
                          </div>
                          <div className="mt-0.5 text-red-800 leading-relaxed">
                            Total nilai SPP saat ini (
                            <strong>{formatRupiah(totalFormNilai)}</strong>) melebihi
                            sisa nilai SPD yang tersedia (
                            <strong>{formatRupiah(selectedSpdInfo.sisaSpd)}</strong>
                            ). Perhitungan sisa SPD: Akumulasi seluruh SPD dari nomor awal s.d. nomor terpilih (
                            <strong>{formatRupiah(selectedSpdInfo.akumulasiSpd)}</strong>) dikurangi nilai seluruh SPP yang telah keluar (
                            <strong>{formatRupiah(selectedSpdInfo.totalSppKeluar)}</strong>). Pembuatan SPP <u>tidak dapat dilanjutkan</u>. Silakan
                            sesuaikan rincian belanja atau pilih SPD lainnya.
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Card Data Penerima */}
              <div className="md:col-span-3 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/50 to-white p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-amber-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900">
                        Data Penerima / Pihak Ketiga
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Informasi nama penerima, bank penyalur, nomor rekening, dan NPWP
                      </p>
                    </div>
                  </div>
                  {isSppLsBarjas && (
                    <button
                      type="button"
                      onClick={() => {
                        setMsPenerimaSearch("");
                        setShowModalPenerimaSpp(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5E0E14] text-white text-xs font-bold hover:bg-[#46090E] transition-colors shrink-0 cursor-pointer shadow-xs"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>Pilih Penerima</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Penerima / Pihak Ketiga
                    </label>
                    <input
                      type="text"
                      value={formHeader.nama_penerima}
                      onChange={(e) =>
                        setFormHeader({
                          ...formHeader,
                          nama_penerima: e.target.value,
                        })
                      }
                      placeholder="Nama Bendahara atau Rekanan"
                      className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Bank Penerima
                    </label>
                    <input
                      type="text"
                      value={formHeader.bank_penerima}
                      onChange={(e) =>
                        setFormHeader({
                          ...formHeader,
                          bank_penerima: e.target.value,
                        })
                      }
                      placeholder="Contoh: 117 BANK SUMUT"
                      className="w-full px-3 py-2 text-xs bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nomor Rekening Penerima
                    </label>
                    <input
                      type="text"
                      value={formHeader.rek_penerima}
                      onChange={(e) =>
                        setFormHeader({
                          ...formHeader,
                          rek_penerima: e.target.value,
                        })
                      }
                      placeholder="Nomor Rekening Bank"
                      className="w-full px-3 py-2 text-xs font-mono bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      NPWP Penerima
                    </label>
                    <input
                      type="text"
                      value={formHeader.npwp_penerima}
                      onChange={(e) =>
                        setFormHeader({
                          ...formHeader,
                          npwp_penerima: e.target.value,
                        })
                      }
                      placeholder="NPWP"
                      className="w-full px-3 py-2 text-xs font-mono bg-white rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                    />
                  </div>
                </div>
              </div>

              {isSppGu && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor LPJ (
                    {jenisSpp === "GU_KKPD"
                      ? "KKPD"
                      : jenisSpp === "TU_NIHIL"
                        ? "TU"
                        : "GU"}
                    ) <span className="text-red-500">*</span>
                  </label>
                  <SearchableSelect
                    options={lpjOptions.map((l) => ({
                      value: l.no_lpj,
                      label: l.keterangan || l.no_lpj,
                      badge: l.no_lpj,
                      subLabel: ``,
                    }))}
                    value={formHeader.no_lpj}
                    disabled={formHeader.isLocked || loadingLpjOptions}
                    onChange={(val) => {
                      const chosen = lpjOptions.find((l) => l.no_lpj === val);
                      if (chosen) {
                        setFormHeader({
                          ...formHeader,
                          no_lpj: chosen.no_lpj,
                          keperluan:
                            chosen.keterangan ||
                            `Penggantian Uang Persediaan (SPP-GU) atas LPJ ${chosen.no_lpj}`,
                        });
                        setFormRincian(
                          (chosen.rincian || []).map((r: any) => ({
                            kd_program: r.kd_program || "-",
                            nm_program: r.nm_program || "-",
                            kd_kegiatan: r.kd_kegiatan || "-",
                            nm_kegiatan: r.nm_kegiatan || "-",
                            kd_sub_kegiatan: r.kd_sub_kegiatan,
                            nm_sub_kegiatan: r.nm_sub_kegiatan,
                            kd_rek6: r.kd_rek6,
                            nm_rek6: r.nm_rek6,
                            nilai: Number(r.nilai) || 0,
                          }))
                        );
                      } else {
                        setFormHeader({ ...formHeader, no_lpj: "" });
                        setFormRincian([]);
                      }
                    }}
                    placeholder={
                      loadingLpjOptions
                        ? "Memuat daftar LPJ..."
                        : "-- Pilih Nomor LPJ --"
                    }
                    searchPlaceholder="Cari nomor LPJ atau keterangan..."
                    clearLabel="-- Pilih Nomor LPJ --"
                    allowClear={!formHeader.isLocked}
                  />
                  <p className="mt-1 text-[11px] text-slate-500">
                    Hanya LPJ yang belum pernah diajukan menjadi SPP yang ditampilkan. Rincian rekening belanja otomatis diringkas dari LPJ terpilih.
                  </p>
                </div>
              )}

              {/* Pejabat Penandatangan */}
              <div className="pt-2 md:col-span-3 border-t border-slate-100">
                <div className="text-xs font-extrabold text-slate-900 mb-2 flex items-center justify-between">
                  <span>Pejabat Penandatangan</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Bendahara Pengeluaran */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#88131A]">
                        Bendahara Pengeluaran
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Role: Bendahara</span>
                    </div>

                    {petugasData.bendaharaList.length > 0 ? (
                      <select
                        value={formHeader.bendaharaNama}
                        onChange={(e) => {
                          const val = e.target.value;
                          const found = petugasData.bendaharaList.find((b) => b.nama === val);
                          setFormHeader((prev) => ({
                            ...prev,
                            bendaharaNama: val,
                            bendaharaNip: found?.nip || prev.bendaharaNip,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-medium"
                      >
                        <option value="">-- Pilih Bendahara Pengeluaran --</option>
                        {petugasData.bendaharaList.map((b) => (
                          <option key={b.id} value={b.nama}>
                            {b.nama}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Nama Bendahara"
                        value={formHeader.bendaharaNama}
                        onChange={(e) =>
                          setFormHeader({
                            ...formHeader,
                            bendaharaNama: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                    )}


                  </div>

                  {/* Kasubag Keuangan (Peneliti Kelengkapan Dokumen SPP) */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#88131A]">
                        Kasubag Keuangan (Peneliti Dokumen)
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Role: Kasubag Keuangan</span>
                    </div>

                    {petugasData.kasubagList.length > 0 ? (
                      <select
                        value={formHeader.kasubagNama}
                        onChange={(e) => {
                          const val = e.target.value;
                          const found = petugasData.kasubagList.find((x) => x.nama === val);
                          setFormHeader((prev) => ({
                            ...prev,
                            kasubagNama: val,
                            kasubagNip: found?.nip || prev.kasubagNip,
                            kasubagJabatan: found?.jabatan || "Kasubag Keuangan",
                            pptkNama: val,
                            pptkNip: found?.nip || prev.pptkNip,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-medium"
                      >
                        <option value="">-- Pilih Kasubag Keuangan --</option>
                        {petugasData.kasubagList.map((x) => (
                          <option key={x.id} value={x.nama}>
                            {x.nama}
                          </option>
                        ))}
                      </select>
                    ) : petugasData.pptkList.length > 0 ? (
                      <select
                        value={formHeader.kasubagNama}
                        onChange={(e) => {
                          const val = e.target.value;
                          const found = petugasData.pptkList.find((x) => x.nama === val);
                          setFormHeader((prev) => ({
                            ...prev,
                            kasubagNama: val,
                            kasubagNip: found?.nip || prev.kasubagNip,
                            kasubagJabatan: found?.jabatan || "Kasubag Keuangan",
                            pptkNama: val,
                            pptkNip: found?.nip || prev.pptkNip,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-medium"
                      >
                        <option value="">-- Pilih Petugas Verifikator / PPTK --</option>
                        {petugasData.pptkList.map((x) => (
                          <option key={x.id} value={x.nama}>
                            {x.nama}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Nama Kasubag Keuangan"
                        value={formHeader.kasubagNama}
                        onChange={(e) =>
                          setFormHeader({
                            ...formHeader,
                            kasubagNama: e.target.value,
                            pptkNama: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">

                    </div>
                  </div>

                  {/* PA / KPA */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[#88131A]">
                        Pengguna Anggaran (PA / KPA)
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Role: PA/KPA</span>
                    </div>

                    {petugasData.paKpaList.length > 0 ? (
                      <select
                        value={formHeader.paKpaNama}
                        onChange={(e) => {
                          const val = e.target.value;
                          const found = petugasData.paKpaList.find((x) => x.nama === val);
                          setFormHeader((prev) => ({
                            ...prev,
                            paKpaNama: val,
                            paKpaNip: found?.nip || prev.paKpaNip,
                          }));
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-medium"
                      >
                        <option value="">-- Pilih PA / KPA --</option>
                        {petugasData.paKpaList.map((x) => (
                          <option key={x.id} value={x.nama}>
                            {x.nama}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        placeholder="Nama PA/KPA"
                        value={formHeader.paKpaNama}
                        onChange={(e) =>
                          setFormHeader({
                            ...formHeader,
                            paKpaNama: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      />
                    )}


                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Rincian Rekening Belanja SPP */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#88131A]" />
                  <span>
                    Rincian Rekening{" "}
                    {jenisSpp === "UP" || jenisSpp === "UP_KKPD" || jenisSpp === "TU"
                      ? "Kas di Bendahara Pengeluaran"
                      : "Belanja"}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {jenisSpp === "UP" || jenisSpp === "UP_KKPD"
                    ? ""
                    : jenisSpp === "TU"
                      ? ""
                      : ""}
                </p>
              </div>

              {formHeader.isLocked ? (
                <div className="px-3.5 py-2 bg-purple-50 text-purple-800 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  <span>Rincian Belanja Terkunci</span>
                </div>
              ) : jenisSpp === "UP" || jenisSpp === "UP_KKPD" ? (
                <button
                  type="button"
                  onClick={handleReloadPenetapanUp}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Tarik Ulang Nilai UP SKPD
                </button>
              ) : jenisSpp === "TU" ? (
                <button
                  type="button"
                  onClick={() => {
                    setFormRincian([
                      {
                        kd_program: "",
                        nm_program: "",
                        kd_kegiatan: "",
                        nm_kegiatan: "",
                        kd_sub_kegiatan: "",
                        nm_sub_kegiatan: "",
                        kd_rek6: "1.1.01.03.01.0001",
                        nm_rek6: "Kas di Bendahara Pengeluaran",
                        nilai: formRincian[0]?.nilai || 0,
                      },
                    ]);
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Rekening Kas
                </button>
              ) : isSppGu ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-800 border border-indigo-200 rounded-xl text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                  Rincian Otomatis dari LPJ
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenRekeningSelector}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Rekening Belanja
                </button>
              )}
            </div>

            {/* Banner Penjelasan Khusus SPP-UP */}
            {(jenisSpp === "UP" || jenisSpp === "UP_KKPD") && (
              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-amber-100 text-amber-900 shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-amber-950">
                      Penetapan Nilai Uang Persediaan ({badgeLabel})
                    </div>
                    <div className="text-[11px] text-amber-800">
                      Nilai otomatis ditarik dari tabel penetapan UP SKPD.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Banner Penjelasan Khusus SPP-TU */}
            {jenisSpp === "TU" && (
              <div className="p-3.5 rounded-xl bg-blue-50/80 border border-blue-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-1.5 rounded-lg bg-blue-100 text-blue-900 shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-blue-950">
                      Rincian Rekening Tambah Uang Persediaan (SPP-TU)
                    </div>
                    <div className="text-[11px] text-blue-800">
                      Rincian otomatis diset ke rekening <strong>1.1.01.03.01.0001 - Kas di Bendahara Pengeluaran</strong>. Silakan masukkan nilai nominal SPP-TU secara manual pada kolom input nilai di bawah.
                    </div>
                  </div>
                </div>
              </div>
            )}

            {formRincian.length === 0 ? (
              <div className="py-12 text-center space-y-3 border-2 border-dashed border-slate-200 rounded-xl">
                <Layers className="w-8 h-8 text-slate-300 mx-auto" />
                <div className="text-xs font-bold text-slate-600">
                  {jenisSpp === "TU"
                    ? "Rekening Kas di Bendahara Pengeluaran belum terpasang"
                    : "Belum ada rekening belanja yang ditambahkan"}
                </div>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                  {jenisSpp === "TU"
                    ? "Klik tombol di bawah untuk memasang rekening 1.1.01.03.01.0001 - Kas di Bendahara Pengeluaran."
                    : 'Klik tombol "Tambah Rekening Belanja" untuk memilih sub kegiatan dan kode rekening belanja yang akan dibayarkan.'}
                </p>
                {jenisSpp === "TU" && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormRincian([
                        {
                          kd_program: "",
                          nm_program: "",
                          kd_kegiatan: "",
                          nm_kegiatan: "",
                          kd_sub_kegiatan: "",
                          nm_sub_kegiatan: "",
                          kd_rek6: "1.1.01.03.01.0001",
                          nm_rek6: "Kas di Bendahara Pengeluaran",
                          nilai: 0,
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-xl text-xs font-bold shadow-sm cursor-pointer mx-auto"
                  >
                    <Plus className="w-4 h-4" />
                    Pasang Rekening Kas di Bendahara Pengeluaran
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-3 w-10 text-center">No</th>
                      <th className="py-3 px-3">Sub Kegiatan</th>
                      <th className="py-3 px-3">Kode & Uraian Rekening</th>
                      <th className="py-3 px-3 w-48 text-right">
                        Nilai SPP (Rp)
                      </th>
                      <th className="py-3 px-3 w-16 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formRincian.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3">
                          {item.kd_sub_kegiatan ? (
                            <>
                              <div className="font-bold text-slate-900 font-mono text-[11px]">
                                {item.kd_sub_kegiatan}
                              </div>
                              <div className="text-slate-600 text-[11px] line-clamp-1">
                                {item.nm_sub_kegiatan}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-400 font-mono text-xs">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 font-mono text-[11px]">
                            {item.kd_rek6}
                          </div>
                          <div className="text-slate-600 text-[11px] line-clamp-1">
                            {item.nm_rek6}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {(() => {
                            const rowSisaSpd =
                              !isSppGu &&
                              jenisSpp !== "UP" &&
                              jenisSpp !== "UP_KKPD" &&
                              jenisSpp !== "TU"
                                ? getRowSisaSpd(item)
                                : undefined;
                            const isRowOver =
                              typeof rowSisaSpd === "number" &&
                              Number(item.nilai || 0) > rowSisaSpd;
                            return (
                              <div className="space-y-1">
                                <input
                                  type="number"
                                  min="0"
                                  max={
                                    typeof rowSisaSpd === "number" &&
                                    rowSisaSpd >= 0
                                      ? rowSisaSpd
                                      : undefined
                                  }
                                  disabled={formHeader.isLocked || isSppGu}
                                  value={item.nilai || ""}
                                  onChange={(e) =>
                                    handleChangeRincianNilai(
                                      idx,
                                      Number(e.target.value) || 0
                                    )
                                  }
                                  className={`w-full px-3 py-1.5 text-xs text-right font-black font-mono rounded-lg border focus:outline-none focus:ring-2 ${
                                    formHeader.isLocked || isSppGu
                                      ? "bg-slate-100 text-slate-600 border-slate-200 cursor-not-allowed"
                                      : isRowOver
                                        ? "border-rose-500 bg-rose-50 text-rose-700 focus:ring-rose-500/20 focus:border-rose-500"
                                        : "border-slate-200 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                                  }`}
                                />
                                {typeof rowSisaSpd === "number" && (
                                  <div
                                    className={`text-[10px] font-semibold ${
                                      isRowOver
                                        ? "text-rose-600"
                                        : "text-slate-500"
                                    }`}
                                  >
                                    {isRowOver
                                      ? `Melebihi Sisa SPD (Maks: ${formatRupiah(rowSisaSpd)})`
                                      : `Sisa SPD: ${formatRupiah(rowSisaSpd)}`}
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {formHeader.isLocked ? (
                            <span className="text-[10px] text-purple-600 font-semibold bg-purple-50 px-2 py-1 rounded border border-purple-100">
                              Terkunci
                            </span>
                          ) : isSppGu ? (
                            <span className="text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-1 rounded border border-indigo-200">
                              Otomatis
                            </span>
                          ) : jenisSpp === "UP" || jenisSpp === "UP_KKPD" || jenisSpp === "TU" ? (
                            <span className="text-[10px] text-slate-400 font-semibold bg-slate-100 px-2 py-1 rounded">
                              Otomatis
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRemoveRincian(idx)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold border-t border-slate-200">
                      <td colSpan={3} className="py-3 px-4 text-right">
                        TOTAL NILAI SPP:
                      </td>
                      <td className="py-3 px-3 text-right text-base font-black font-mono text-[#88131A]">
                        {formatRupiah(totalFormNilai)}
                      </td>
                      <td></td>
                    </tr>
                    {totalFormNilai > 0 && (
                      <tr className="bg-red-50/30">
                        <td
                          colSpan={5}
                          className="py-2 px-4 text-xs italic text-slate-600 font-medium"
                        >
                          Terbilang: {terbilang(totalFormNilai)} rupiah
                        </td>
                      </tr>
                    )}
                  </tfoot>
                </table>
              </div>
            )}
          </div>

          {/* Bottom Actions Form */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <button
              type="button"
              disabled={savingSpp}
              onClick={() => setCurrentStep(3)}
              className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              Batal & Kembali
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {formHeader.isLocked ? (
                <div className="px-4 py-2.5 bg-purple-100 text-purple-900 border border-purple-200 rounded-xl text-xs font-extrabold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  <span>Dokumen Terkunci — Telah Diterbitkan SPM</span>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={savingSpp || isOverSpdLimit || isAnyRincianOverSpd}
                    onClick={() => handleSaveSpp("DRAFT")}
                    className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    title={
                      isOverSpdLimit || isAnyRincianOverSpd
                        ? "Nilai SPP / rincian rekening melebihi sisa SPD yang tersedia. Pembuatan SPP tidak dapat dilanjutkan."
                        : ""
                    }
                  >
                    {savingSpp ? "Menyimpan..." : "Simpan sebagai Draft"}
                  </button>

                  <button
                    type="button"
                    disabled={savingSpp || isOverSpdLimit || isAnyRincianOverSpd}
                    onClick={() => handleSaveSpp("DIAJUKAN")}
                    className="px-5 py-2.5 text-xs font-bold text-white bg-[#5E0E14] hover:bg-[#46090E] rounded-xl transition-colors cursor-pointer shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2"
                    title={
                      isOverSpdLimit || isAnyRincianOverSpd
                        ? "Nilai SPP / rincian rekening melebihi sisa SPD yang tersedia. Pembuatan SPP tidak dapat dilanjutkan."
                        : ""
                    }
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {savingSpp ? "Memproses..." : "Simpan & Ajukan SPP"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL PILIH REKENING BELANJA (KONTROL PAGU DPA & SPD)          */}
      {/* ============================================================== */}
      {showRekeningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {jenisSpp === "LS_BARANG_JASA"
                    ? "Pilih Kuitansi SPJ (LS - Diajukan)"
                    : "Pilih Rekening Belanja DPA"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {jenisSpp === "LS_BARANG_JASA"
                    ? "Daftar kuitansi SPJ berstatus DIAJUKAN dengan jenis pembayaran LS"
                    : "Daftar rekening belanja yang memiliki batas pagu SPD terbit"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRekeningModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Search */}
            <div className="p-4 bg-slate-50 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={
                    jenisSpp === "LS_BARANG_JASA"
                      ? "Cari nomor kuitansi, uraian, penerima, sub kegiatan, atau rekening..."
                      : "Cari kegiatan, sub kegiatan, atau rekening belanja..."
                  }
                  value={searchRekening}
                  onChange={(e) => setSearchRekening(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>
            </div>

            {/* List Rekening / Kuitansi LS */}
            <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-100">
              {loadingRekeningRef ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  {jenisSpp === "LS_BARANG_JASA"
                    ? "Memuat daftar kuitansi SPJ (LS - Diajukan)..."
                    : "Memeriksa pagu DPA dan akumulasi SPD..."}
                </div>
              ) : jenisSpp === "LS_BARANG_JASA" ? (
                filteredKwitansiLs.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Tidak ada kuitansi SPJ berstatus DIAJUKAN dengan jenis pembayaran LS untuk OPD ini.
                  </div>
                ) : (
                  filteredKwitansiLs.map((k) => {
                    const isAvailable = k.sisaSpd > 0;
                    return (
                      <div
                        key={k.kwitansiId}
                        className="py-3 px-2 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors"
                      >
                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                              {k.nomor}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                              {k.tanggal}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                              LS • DIAJUKAN
                            </span>
                            {k.penerimaNama && (
                              <span className="text-[11px] font-semibold text-slate-700">
                                • {k.penerimaNama}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                              {k.kd_sub_kegiatan}
                            </span>
                            <span className="text-xs font-bold text-slate-800 truncate">
                              {k.nm_sub_kegiatan}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-extrabold text-[#88131A]">
                              {k.kd_rek6}
                            </span>
                            <span className="text-xs text-slate-700 font-medium truncate">
                              {k.nm_rek6}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 line-clamp-1">
                            {k.uraian}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-0.5">
                            <span className="font-bold text-slate-900">
                              Nilai Kuitansi: {formatRupiah(k.nilai)}
                            </span>
                            <span
                              className={`font-bold ${
                                isAvailable ? "text-emerald-700" : "text-red-600"
                              }`}
                            >
                              Sisa SPD: {formatRupiah(k.sisaSpd)}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => handleSelectKwitansiLs(k)}
                            className="px-3 py-1.5 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                          >
                            Pilih Kuitansi
                          </button>
                        </div>
                      </div>
                    );
                  })
                )
              ) : filteredRekeningRef.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Tidak ada rekening belanja yang ditemukan untuk OPD ini.
                </div>
              ) : (
                filteredRekeningRef.map((ref, idx) => {
                  const sisaSpd = ref.sisaSpd;
                  const isAvailable = sisaSpd > 0;
                  return (
                    <div
                      key={idx}
                      className="py-3 px-2 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                            {ref.kd_sub_kegiatan}
                          </span>
                          <span className="text-xs font-bold text-slate-800 truncate">
                            {ref.nm_sub_kegiatan}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-extrabold text-[#88131A]">
                            {ref.kd_rek6}
                          </span>
                          <span className="text-xs text-slate-700 font-medium truncate">
                            {ref.nm_rek6}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pt-1">
                          <span>Pagu DPA: {formatRupiah(ref.paguDpa)}</span>
                          <span>Batas SPD: {formatRupiah(ref.totalSpd)}</span>
                          <span>
                            SPP Lalu: {formatRupiah(ref.totalSppLalu)}
                          </span>
                          <span
                            className={`font-bold ${isAvailable ? "text-emerald-700" : "text-red-600"
                              }`}
                          >
                            Sisa SPD: {formatRupiah(sisaSpd)}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleSelectRekening(ref)}
                          className="px-3 py-1.5 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                          Pilih Rekening
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL PILIH SPD TERBIT                                         */}
      {/* ============================================================== */}
      {showSpdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#88131A]" />
                  <span>Pilih Surat Penyediaan Dana (SPD) Terbit</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  [{selectedOpd?.kd_skpd}] {selectedOpd?.nm_skpd} - Dokumen SPD yang telah diterbitkan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSpdModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Search SPD */}
            <div className="p-4 bg-slate-50 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nomor SPD, triwulan, atau uraian..."
                  value={searchSpdModal}
                  onChange={(e) => setSearchSpdModal(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>
            </div>

            {/* List SPD Terbit */}
            <div className="p-4 overflow-y-auto flex-1 divide-y divide-slate-100">
              {loadingSpdList ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Memuat daftar dokumen SPD terbit...
                </div>
              ) : filteredSpdTerbit.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <FileText className="w-8 h-8 text-slate-300 mx-auto" />
                  <div className="text-xs font-bold text-slate-600">
                    Tidak ada dokumen SPD terbit yang ditemukan
                  </div>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    Pastikan Surat Penyediaan Dana (SPD) untuk SKPD ini telah diterbitkan pada menu Surat Penyediaan Dana (SPD).
                  </p>
                </div>
              ) : (
                filteredSpdTerbit.map((spd, idx) => {
                  const sisa =
                    spd.sisaNilai !== undefined ? spd.sisaNilai : spd.totalNilai;
                  const isHabis = sisa <= 0;
                  return (
                    <div
                      key={idx}
                      className="py-3.5 px-3 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50 rounded-xl transition-colors"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-black text-[#88131A]">
                            {spd.no_spd}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            {spd.periode || `Triwulan ${spd.triwulan}`}
                          </span>
                          {isHabis && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                              Pagu Habis
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span>
                            Tanggal SPD: <strong>{spd.tgl_spd || "-"}</strong>
                          </span>
                          {spd.countRekening && (
                            <span>• {spd.countRekening} Rekening</span>
                          )}
                        </div>
                        {spd.keterangan && (
                          <div className="text-xs text-slate-700 font-medium line-clamp-1">
                            {spd.keterangan}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs pt-1 font-mono">
                          <span className="text-slate-600">
                            Nilai SPD Ini:{" "}
                            <strong className="text-slate-900">
                              {formatRupiah(spd.totalNilai || spd.nilaiSpd)}
                            </strong>
                          </span>
                          <span className="text-blue-900 font-semibold">
                            Akumulasi SPD (Awal s.d. Ini):{" "}
                            <strong className="font-bold">
                              {formatRupiah(spd.akumulasiSpd || spd.totalNilai)}
                            </strong>
                          </span>
                          <span className="text-slate-500">
                            Seluruh SPP Keluar:{" "}
                            <strong className="text-slate-900">
                              {formatRupiah(
                                spd.totalSppKeluar || spd.usedNilai || 0
                              )}
                            </strong>
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${isHabis
                              ? "bg-red-100 text-red-800 border border-red-200"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              }`}
                          >
                            Sisa Nilai SPD: {formatRupiah(sisa)}
                          </span>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center justify-end">
                        <button
                          type="button"
                          onClick={() => handleSelectSpd(spd)}
                          className="px-3.5 py-1.5 bg-[#5E0E14] hover:bg-[#46090E] text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Pilih SPD Ini
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL PILIH PENERIMA DARI ms_penerima (SPP-LS BARJAS)          */}
      {/* ============================================================== */}
      {showModalPenerimaSpp && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in fade-in">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#88131A]" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Pilih Penerima / Pihak Ketiga ({filteredMsPenerima.length} data)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {selectedOpd
                      ? `${selectedOpd.kd_skpd} — ${selectedOpd.nm_skpd}`
                      : "Semua OPD"}
                    {selectedUnit
                      ? ` • Unit: ${selectedUnit.kd_unit} — ${selectedUnit.nm_unit}`
                      : " • Semua Unit / Induk"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModalPenerimaSpp(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs overflow-y-auto">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={msPenerimaSearch}
                  onChange={(e) => setMsPenerimaSearch(e.target.value)}
                  placeholder="Cari nama penerima, bank, nomor rekening, atau NPWP..."
                  className="w-full pl-9 pr-3 py-2 bg-white rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#88131A]/20 focus:border-[#88131A]"
                />
              </div>

              <div className="max-h-80 overflow-y-auto bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                {loadingMsPenerima ? (
                  <div className="py-10 text-center text-slate-400 text-xs">
                    Memuat daftar penerima...
                  </div>
                ) : filteredMsPenerima.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 text-xs px-4">
                    Tidak ada data penerima yang cocok di master penerima. Tutup dialog ini untuk mengisi penerima secara manual.
                  </div>
                ) : (
                  filteredMsPenerima.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectMsPenerima(item)}
                      className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-amber-50/60 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">
                          {item.nm_penerima}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {item.bank_penerima} •{" "}
                          <span className="font-mono font-semibold text-slate-700">
                            {item.rek_penerima}
                          </span>
                          {item.npwp ? ` • NPWP: ${item.npwp}` : ""}
                        </p>
                      </div>
                      <span className="px-3 py-1.5 rounded-lg bg-[#5E0E14] text-white text-[11px] font-semibold shrink-0">
                        Pilih
                      </span>
                    </button>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setShowModalPenerimaSpp(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Tutup / Input Manual
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL CETAK DOKUMEN RESMI (5 Format Laporan sesuai Folder SPP) */}
      {/* ============================================================== */}
      <SppPrintModal
        isOpen={Boolean(printTarget)}
        onClose={() => setPrintTarget(null)}
        sppData={printTarget}
        loading={loadingPrint}
      />

      {/* Dialog Konfirmasi Hapus */}
      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Hapus Dokumen SPP"
        entityName="Dokumen SPP"
        itemCode={deleteTarget?.no_spp}
        itemLabel={deleteTarget?.keperluan}
        description={`Apakah Anda yakin ingin menghapus dokumen SPP "${deleteTarget?.no_spp}" senilai ${formatRupiah(deleteTarget?.nilai || 0)}? Data yang dihapus tidak dapat dipulihkan.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
