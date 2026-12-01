"use client";

import React, { useEffect, useMemo, useState } from "react";
import SearchableSelect, { SelectOption } from "@/components/ui/SearchableSelect";
import {
  ShoppingCart,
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
  Wallet,
  X,
  CheckCircle2,
} from "lucide-react";

type JnsBelanja = "PERSEDIAAN" | "MODAL";
type TujuanPemesanan = "PEJABAT PEMBUAT KOMITMEN" | "PEJABAT PENGADAAN";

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

interface SubKegiatanOption {
  id: string;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit: string | null;
  nm_unit: string | null;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  pptkNama: string | null;
  pptkNip: string | null;
}

interface RekeningOption {
  id: string;
  kd_rek6: string;
  nm_rek6: string;
  nilai: number | string;
  nilai_ubah: number | string;
}

interface TrdpoItem {
  trdpoId: string;
  kd_barang: string;
  nm_barang: string;
  satuan: string;
  harga: number;
  volumeAnggaran: number;
  volumeTerpesan: number;
  sisaVolume: number;
  totalAnggaran: number;
  anggaranTerpesan: number;
  sisaAnggaran: number;
  isPaketMode: boolean;
}

interface SshItem {
  sshId: string;
  jenis: string;
  kd_barang: string;
  nm_barang: string;
  satuan: string;
  harga: number;
}

interface DetailLine {
  trdpoId: string | null;
  sshId: string | null;
  kd_barang: string;
  nm_barang: string;
  jumlah: number;
  harga: number;
  satuan: string;
  sisaVolume: number;
  sisaAnggaran: number;
  isPaketMode: boolean;
  sumber: "TRDPO" | "SSH";
}

interface NotaRow {
  id: string;
  tahunAnggaran: number;
  no_pemesanan: string;
  no_rup: string | null;
  tgl_pemesanan: string;
  tujuan: TujuanPemesanan;
  dari: string | null;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit: string | null;
  nm_unit: string | null;
  keterangan: string | null;
  kd_sub_kegiatan: string;
  nm_sub_kegiatan: string;
  kd_rek6: string;
  nm_rek6: string;
  jns_belanja: JnsBelanja;
  pptkNama: string | null;
  jumlah_item: number;
  total_nilai: number;
  status?: number;
  isOrdered?: boolean;
}

function formatRp(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(val || 0));
}

function terbilang(n: number): string {
  const bilangan = [
    "",
    "satu",
    "dua",
    "tiga",
    "empat",
    "lima",
    "enam",
    "tujuh",
    "delapan",
    "sembilan",
    "sepuluh",
    "sebelas",
  ];
  const val = Math.floor(Math.abs(n));
  if (val === 0) return "nol";
  if (val < 12) return bilangan[val];
  if (val < 20) return `${terbilang(val - 10)} belas`;
  if (val < 100)
    return `${terbilang(Math.floor(val / 10))} puluh${val % 10 ? " " + terbilang(val % 10) : ""}`;
  if (val < 200) return `seratus${val - 100 ? " " + terbilang(val - 100) : ""}`;
  if (val < 1000)
    return `${terbilang(Math.floor(val / 100))} ratus${val % 100 ? " " + terbilang(val % 100) : ""}`;
  if (val < 2000) return `seribu${val - 1000 ? " " + terbilang(val - 1000) : ""}`;
  if (val < 1000000)
    return `${terbilang(Math.floor(val / 1000))} ribu${val % 1000 ? " " + terbilang(val % 1000) : ""}`;
  if (val < 1000000000)
    return `${terbilang(Math.floor(val / 1000000))} juta${val % 1000000 ? " " + terbilang(val % 1000000) : ""}`;
  if (val < 1000000000000)
    return `${terbilang(Math.floor(val / 1000000000))} milyar${val % 1000000000 ? " " + terbilang(val % 1000000000) : ""}`;
  return `${terbilang(Math.floor(val / 1000000000000))} triliun${val % 1000000000000 ? " " + terbilang(val % 1000000000000) : ""}`;
}

function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function NotaPemesananView() {
  // 1: Pilih OPD -> 2: Pilih Unit -> 3: Daftar Pemesanan -> 4: Form Pemesanan
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  const [isSuperadmin, setIsSuperadmin] = useState(false);
  const [tahunAnggaran, setTahunAnggaran] = useState(2026);
  const [opds, setOpds] = useState<OpdOption[]>([]);
  const [units, setUnits] = useState<UnitOption[]>([]);
  const [loadingScope, setLoadingScope] = useState(true);

  const [selectedOpd, setSelectedOpd] = useState<OpdOption | null>(null);
  const [selectedUnit, setSelectedUnit] = useState<UnitOption | null>(null);
  const [searchOpd, setSearchOpd] = useState("");
  const [searchUnit, setSearchUnit] = useState("");

  // Step 3: Daftar Pemesanan
  const [filterJenis, setFilterJenis] = useState<"ALL" | JnsBelanja>("ALL");
  const [searchText, setSearchText] = useState("");
  const [list, setList] = useState<NotaRow[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Step 4: Form Pemesanan
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [noPemesanan, setNoPemesanan] = useState("");
  const [noRup, setNoRup] = useState("");
  const [tglPemesanan, setTglPemesanan] = useState(getTodayStr());
  const [formTujuan, setFormTujuan] = useState<TujuanPemesanan>("PEJABAT PEMBUAT KOMITMEN");
  const [formDari, setFormDari] = useState("");
  const [formSubKeg, setFormSubKeg] = useState("");
  const [formJenis, setFormJenis] = useState<JnsBelanja>("PERSEDIAAN");
  const [formRek, setFormRek] = useState("");
  const [formKeterangan, setFormKeterangan] = useState("");

  const [subKegOptions, setSubKegOptions] = useState<SubKegiatanOption[]>([]);
  const [rekOptions, setRekOptions] = useState<RekeningOption[]>([]);
  const [trdpoItems, setTrdpoItems] = useState<TrdpoItem[]>([]);
  const [paguRekening, setPaguRekening] = useState(0);
  const [sisaPaguRekening, setSisaPaguRekening] = useState(0);
  const [details, setDetails] = useState<DetailLine[]>([]);

  // Dialog Form Rincian Barang (Tab TRDPO & SSH)
  const [barangDialogOpen, setBarangDialogOpen] = useState(false);
  const [dialogTab, setDialogTab] = useState<"TRDPO" | "SSH">("TRDPO");
  const [dialogSearch, setDialogSearch] = useState("");
  const [dialogQtyMap, setDialogQtyMap] = useState<Record<string, number>>({});
  const [dialogPriceMap, setDialogPriceMap] = useState<Record<string, number>>({});
  const [sshItems, setSshItems] = useState<SshItem[]>([]);
  const [sshSearch, setSshSearch] = useState("");
  const [loadingSsh, setLoadingSsh] = useState(false);
  const [sshQtyMap, setSshQtyMap] = useState<Record<string, number>>({});
  const [dialogError, setDialogError] = useState<string | null>(null);

  // Modal Pratinjau Dokumen Nota Dinas
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printData, setPrintData] = useState<any | null>(null);

  useEffect(() => {
    async function loadScope() {
      setLoadingScope(true);
      try {
        const res = await fetch("/api/penatausahaan/pengajuan/nota-pemesanan?option=scope");
        const json = await res.json();
        if (json.success && json.data) {
          const sa = Boolean(json.data.isSuperadmin);
          setIsSuperadmin(sa);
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
        console.error("Gagal memuat scope Nota Pemesanan:", e);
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
      const p = new URLSearchParams();
      p.set("tahun", String(tahunAnggaran));
      p.set("kd_skpd", selectedOpd.kd_skpd);
      if (selectedUnit) p.set("kd_unit", selectedUnit.kd_unit);
      if (filterJenis !== "ALL") p.set("jns_belanja", filterJenis);
      if (searchText.trim()) p.set("search", searchText.trim());

      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan?${p.toString()}`);
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal memuat data." });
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
  }, [currentStep, selectedOpd, selectedUnit, filterJenis]);

  // Load Sub Kegiatan when Step 4 active
  useEffect(() => {
    if (currentStep !== 4 || !selectedOpd) {
      setSubKegOptions([]);
      return;
    }
    async function loadSubKeg() {
      const p = new URLSearchParams({
        option: "sub-kegiatan",
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd!.kd_skpd,
      });
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan?${p.toString()}`);
      const json = await res.json();
      if (json.success) setSubKegOptions(json.data || []);
    }
    loadSubKeg();
  }, [currentStep, selectedOpd, tahunAnggaran]);

  // Load Rekening when sub kegiatan + jenis belanja changes
  useEffect(() => {
    if (currentStep !== 4 || !selectedOpd || !formSubKeg) {
      setRekOptions([]);
      return;
    }
    async function loadRek() {
      const p = new URLSearchParams({
        option: "rekening",
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd!.kd_skpd,
        kd_sub_kegiatan: formSubKeg,
        jns_belanja: formJenis,
      });
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan?${p.toString()}`);
      const json = await res.json();
      if (json.success) setRekOptions(json.data || []);
    }
    loadRek();
  }, [currentStep, selectedOpd, formSubKeg, formJenis, tahunAnggaran]);

  // Load TRDPO items when rekening changes
  useEffect(() => {
    if (currentStep !== 4 || !selectedOpd || !formSubKeg || !formRek) {
      setTrdpoItems([]);
      setPaguRekening(0);
      setSisaPaguRekening(0);
      return;
    }
    async function loadTrdpo() {
      const p = new URLSearchParams({
        option: "trdpo",
        tahun: String(tahunAnggaran),
        kd_skpd: selectedOpd!.kd_skpd,
        kd_sub_kegiatan: formSubKeg,
        kd_rek6: formRek,
      });
      if (editId) p.set("excludeHeaderId", editId);
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan?${p.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        if (Array.isArray(json.data)) {
          setTrdpoItems(json.data);
        } else {
          setTrdpoItems(json.data.items || []);
          setPaguRekening(Number(json.data.paguRekening || 0));
          setSisaPaguRekening(Number(json.data.sisaPaguRekening || 0));
        }
      }
    }
    loadTrdpo();
  }, [currentStep, selectedOpd, formSubKeg, formRek, editId, tahunAnggaran]);

  // Sync sisaVolume & sisaAnggaran from trdpoItems when editing
  useEffect(() => {
    if (trdpoItems.length === 0 || details.length === 0) return;
    const map = new Map(trdpoItems.map((it) => [it.trdpoId, it]));
    setDetails((prev) =>
      prev.map((d) => {
        if (!d.trdpoId) return d;
        const ref = map.get(d.trdpoId);
        return ref
          ? {
            ...d,
            sisaVolume: ref.sisaVolume,
            sisaAnggaran: ref.sisaAnggaran,
            isPaketMode: ref.isPaketMode,
            harga: ref.isPaketMode ? d.harga : ref.harga,
            satuan: ref.satuan,
          }
          : d;
      })
    );
  }, [trdpoItems]);

  const subKegSelectOptions: SelectOption[] = useMemo(
    () =>
      subKegOptions.map((s) => ({
        value: s.kd_sub_kegiatan,
        label: `${s.kd_sub_kegiatan} | ${s.nm_sub_kegiatan}`,
      })),
    [subKegOptions]
  );

  const rekSelectOptions: SelectOption[] = useMemo(
    () =>
      rekOptions.map((r) => ({
        value: r.kd_rek6,
        label: `${r.kd_rek6} | ${r.nm_rek6}`,
      })),
    [rekOptions]
  );

  const trdpoSelectOptions: SelectOption[] = useMemo(
    () =>
      trdpoItems.map((t) => ({
        value: t.trdpoId,
        label: `${t.kd_barang} | ${t.nm_barang} (Sisa: ${t.sisaVolume} ${t.satuan})`,
      })),
    [trdpoItems]
  );

  const filteredDialogTrdpo = useMemo(() => {
    const q = dialogSearch.trim().toLowerCase();
    if (!q) return trdpoItems;
    return trdpoItems.filter(
      (t) =>
        t.kd_barang.toLowerCase().includes(q) ||
        t.nm_barang.toLowerCase().includes(q)
    );
  }, [trdpoItems, dialogSearch]);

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
    setFormSubKeg("");
    setFormJenis("PERSEDIAAN");
    setFormTujuan("PEJABAT PEMBUAT KOMITMEN");
    setFormDari(selectedUnit?.nm_unit || selectedOpd.nm_skpd || "");
    setFormRek("");
    setFormKeterangan("");
    setTglPemesanan(getTodayStr());
    setDetails([]);
    setNoPemesanan("");
    setNoRup("");
    setCurrentStep(4);

    try {
      const res = await fetch(
        `/api/penatausahaan/pengajuan/nota-pemesanan?option=next-nomor&tahun=${tahunAnggaran}&kd_skpd=${encodeURIComponent(
          selectedOpd.kd_skpd
        )}`
      );
      const json = await res.json();
      if (json.success && json.data?.no_pemesanan) {
        setNoPemesanan(json.data.no_pemesanan);
      }
    } catch {
      // ignore
    }
  }

  async function openEditForm(id: string) {
    setBanner(null);
    try {
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan/${id}`);
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal memuat detail." });
        return;
      }
      const d = json.data;
      setEditId(d.id);
      setNoPemesanan(d.no_pemesanan);
      setNoRup(d.no_rup || "");
      setTglPemesanan(d.tgl_pemesanan);
      setFormTujuan(
        d.tujuan === "PEJABAT PENGADAAN"
          ? "PEJABAT PENGADAAN"
          : "PEJABAT PEMBUAT KOMITMEN"
      );
      setFormDari(d.dari || d.nm_unit || d.nm_skpd || "");
      setFormSubKeg(d.kd_sub_kegiatan);
      setFormJenis(d.jns_belanja);
      setFormRek(d.kd_rek6);
      setFormKeterangan(d.keterangan || "");
      setDetails(
        (d.details || []).map((it: any) => ({
          trdpoId: it.trdpoId || null,
          sshId: it.sshId || null,
          kd_barang: it.kd_barang,
          nm_barang: it.nm_barang,
          jumlah: it.jumlah,
          harga: it.harga,
          satuan: it.satuan,
          sisaVolume: it.jumlah,
          sisaAnggaran: it.jumlah * it.harga,
          isPaketMode: ["paket", "set", "tahun"].includes(
            String(it.satuan || "").trim().toLowerCase()
          ),
          sumber: it.sshId ? "SSH" : "TRDPO",
        }))
      );
      setCurrentStep(4);
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  async function loadSshList(searchVal: string) {
    setLoadingSsh(true);
    try {
      const p = new URLSearchParams({
        option: "ssh",
        tahun: String(tahunAnggaran),
      });
      if (searchVal.trim()) p.set("search", searchVal.trim());
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan?${p.toString()}`);
      const json = await res.json();
      if (json.success) {
        const items: SshItem[] = json.data || [];
        setSshItems(items);
        setSshQtyMap((prev) => {
          const next = { ...prev };
          for (const it of items) {
            if (next[it.sshId] === undefined) next[it.sshId] = 1;
          }
          return next;
        });
      }
    } catch {
      // ignore
    } finally {
      setLoadingSsh(false);
    }
  }

  function openBarangDialog() {
    if (!formRek) {
      setBanner({
        type: "error",
        text: "Pilih Sub Kegiatan dan Rekening Belanja terlebih dahulu sebelum menambah barang.",
      });
      return;
    }
    setDialogError(null);
    setDialogTab("TRDPO");
    setDialogSearch("");
    const initQty: Record<string, number> = {};
    const initPrice: Record<string, number> = {};
    for (const item of trdpoItems) {
      initQty[item.trdpoId] = item.isPaketMode
        ? 1
        : item.sisaVolume >= 1
          ? 1
          : item.sisaVolume;
      initPrice[item.trdpoId] = item.isPaketMode
        ? Math.min(item.harga, item.sisaAnggaran)
        : item.harga;
    }
    setDialogQtyMap(initQty);
    setDialogPriceMap(initPrice);
    setBarangDialogOpen(true);
    loadSshList(sshSearch);
  }

  function handleAddBarangFromDialog(item: TrdpoItem) {
    setDialogError(null);
    if (details.some((d) => d.trdpoId === item.trdpoId)) {
      setDialogError(`Barang "${item.nm_barang}" sudah ada di daftar.`);
      return;
    }
    const qty = Number(dialogQtyMap[item.trdpoId] ?? 1);
    if (qty <= 0) {
      setDialogError(`Jumlah pemesanan "${item.nm_barang}" harus lebih besar dari 0.`);
      return;
    }

    if (item.isPaketMode) {
      if (item.sisaAnggaran <= 0) {
        setDialogError(`Sisa anggaran untuk "${item.nm_barang}" sudah habis.`);
        return;
      }
      const hargaInput = Number(dialogPriceMap[item.trdpoId] ?? item.harga);
      if (hargaInput <= 0) {
        setDialogError(`Harga untuk "${item.nm_barang}" harus lebih besar dari 0.`);
        return;
      }
      if (qty * hargaInput > item.sisaAnggaran + 0.01) {
        setDialogError(
          `Total nilai "${item.nm_barang}" (Rp ${formatRp(qty * hargaInput)}) melebihi sisa anggaran (Rp ${formatRp(item.sisaAnggaran)}).`
        );
        return;
      }

      setDetails((prev) => [
        ...prev,
        {
          trdpoId: item.trdpoId,
          sshId: null,
          kd_barang: item.kd_barang,
          nm_barang: item.nm_barang,
          jumlah: qty,
          harga: hargaInput,
          satuan: item.satuan,
          sisaVolume: item.sisaVolume,
          sisaAnggaran: item.sisaAnggaran,
          isPaketMode: true,
          sumber: "TRDPO",
        },
      ]);
      return;
    }

    if (item.sisaVolume <= 0) {
      setDialogError(`Sisa volume TRDPO untuk "${item.nm_barang}" sudah habis (0).`);
      return;
    }
    if (qty > item.sisaVolume) {
      setDialogError(
        `Jumlah "${item.nm_barang}" (${qty}) melebihi sisa volume TRDPO (${item.sisaVolume} ${item.satuan}).`
      );
      return;
    }

    setDetails((prev) => [
      ...prev,
      {
        trdpoId: item.trdpoId,
        sshId: null,
        kd_barang: item.kd_barang,
        nm_barang: item.nm_barang,
        jumlah: qty,
        harga: item.harga,
        satuan: item.satuan,
        sisaVolume: item.sisaVolume,
        sisaAnggaran: item.sisaAnggaran,
        isPaketMode: false,
        sumber: "TRDPO",
      },
    ]);
  }

  function handleAddSshFromDialog(item: SshItem) {
    setDialogError(null);
    if (details.some((d) => d.sshId === item.sshId)) {
      setDialogError(`Barang SSH "${item.nm_barang}" sudah ada di daftar.`);
      return;
    }
    const qty = Number(sshQtyMap[item.sshId] ?? 1);
    if (qty <= 0) {
      setDialogError(`Jumlah pemesanan "${item.nm_barang}" harus lebih besar dari 0.`);
      return;
    }
    const newTotal = grandTotalForm + qty * item.harga;
    if (newTotal > sisaPaguRekening + 0.01) {
      setDialogError(
        `Total pesanan (Rp ${formatRp(newTotal)}) melebihi sisa pagu rekening (Rp ${formatRp(sisaPaguRekening)}).`
      );
      return;
    }

    setDetails((prev) => [
      ...prev,
      {
        trdpoId: null,
        sshId: item.sshId,
        kd_barang: item.kd_barang,
        nm_barang: item.nm_barang,
        jumlah: qty,
        harga: item.harga,
        satuan: item.satuan,
        sisaVolume: 0,
        sisaAnggaran: sisaPaguRekening,
        isPaketMode: false,
        sumber: "SSH",
      },
    ]);
  }

  async function handleSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedOpd) return;
    setBanner(null);

    if (!formSubKeg || !formRek) {
      setBanner({ type: "error", text: "Sub Kegiatan dan Rekening Belanja wajib dipilih." });
      return;
    }
    if (details.length === 0) {
      setBanner({ type: "error", text: "Tambahkan minimal 1 rincian barang." });
      return;
    }
    for (const d of details) {
      if (d.jumlah <= 0) {
        setBanner({
          type: "error",
          text: `Jumlah untuk "${d.nm_barang}" harus lebih dari 0.`,
        });
        return;
      }
      if (d.sumber === "TRDPO") {
        if (d.isPaketMode) {
          if (d.harga <= 0) {
            setBanner({
              type: "error",
              text: `Harga untuk "${d.nm_barang}" harus lebih dari 0.`,
            });
            return;
          }
          if (d.jumlah * d.harga > d.sisaAnggaran + 0.01) {
            setBanner({
              type: "error",
              text: `Total nilai "${d.nm_barang}" melebihi sisa anggaran (Rp ${formatRp(d.sisaAnggaran)}).`,
            });
            return;
          }
        } else if (d.jumlah > d.sisaVolume) {
          setBanner({
            type: "error",
            text: `Jumlah untuk "${d.nm_barang}" (${d.jumlah}) melebihi sisa volume (${d.sisaVolume}).`,
          });
          return;
        }
      }
    }

    if (grandTotalForm > sisaPaguRekening + 0.01) {
      setBanner({
        type: "error",
        text: `Grand total pemesanan (Rp ${formatRp(grandTotalForm)}) melebihi sisa pagu rekening (Rp ${formatRp(sisaPaguRekening)}).`,
      });
      return;
    }

    const subObj = subKegOptions.find((s) => s.kd_sub_kegiatan === formSubKeg);
    const rekObj = rekOptions.find((r) => r.kd_rek6 === formRek);

    setSaving(true);
    try {
      const payload = {
        no_pemesanan: noPemesanan.trim(),
        no_rup: noRup.trim() || null,
        tgl_pemesanan: tglPemesanan,
        tujuan: formTujuan,
        dari: formDari.trim() || selectedUnit?.nm_unit || selectedOpd.nm_skpd,
        tahunAnggaran,
        kd_skpd: selectedOpd.kd_skpd,
        nm_skpd: selectedOpd.nm_skpd,
        kd_unit: selectedUnit?.kd_unit || null,
        nm_unit: selectedUnit?.nm_unit || null,
        keterangan: formKeterangan,
        kd_sub_kegiatan: formSubKeg,
        nm_sub_kegiatan: subObj?.nm_sub_kegiatan || "",
        kd_rek6: formRek,
        nm_rek6: rekObj?.nm_rek6 || "",
        jns_belanja: formJenis,
        details: details.map((d) => ({
          trdpoId: d.trdpoId,
          sshId: d.sshId,
          jumlah: d.jumlah,
          harga: d.harga,
        })),
      };

      const url = editId
        ? `/api/penatausahaan/pengajuan/nota-pemesanan/${editId}`
        : "/api/penatausahaan/pengajuan/nota-pemesanan";
      const res = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal menyimpan Nota Pemesanan." });
        return;
      }

      setBanner({
        type: "success",
        text: `Nota Pemesanan ${json.data?.no_pemesanan || ""} berhasil disimpan.`,
      });
      setCurrentStep(3);
    } catch {
      setBanner({ type: "error", text: "Terjadi kesalahan saat menyimpan." });
    } finally {
      setSaving(false);
    }
  }


  async function handleDelete(id: string, nomor: string) {
    if (!confirm(`Hapus Nota Pemesanan "${nomor}"?`)) return;
    try {
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan/${id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal menghapus." });
        return;
      }
      setBanner({ type: "success", text: `Nota Pemesanan "${nomor}" berhasil dihapus.` });
      await fetchList();
    } catch {
      setBanner({ type: "error", text: "Gagal menghubungi server." });
    }
  }

  async function handlePrint(id: string) {
    setBanner(null);
    try {
      const res = await fetch(`/api/penatausahaan/pengajuan/nota-pemesanan/${id}`);
      const json = await res.json();
      if (!json.success) {
        setBanner({ type: "error", text: json.error || "Gagal memuat pratinjau dokumen." });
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
        {/* HEADER + STEPPER (seragam dengan KwitansiView) */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#5E0E14] to-[#88131A] text-white flex items-center justify-center shadow-sm">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-extrabold text-slate-900">
                    Nota Pemesanan Barang
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#5E0E14]/10 text-[#5E0E14] text-[11px] font-bold">
                    TA {tahunAnggaran}
                  </span>
                </div>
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
              { step: 3, label: "3. Daftar Pemesanan", icon: ShoppingCart },
              { step: 4, label: "4. Form Pemesanan", icon: FileText },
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
                      {s.step === 4 && (noPemesanan || "Formulir Baru")}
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

        {/* TAHAP 1: PILIH ORGANISASI PERANGKAT DAERAH (OPD) */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6 animate-in fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[#991B1B]" />
                  <span>Tahap 1: Pilih Perangkat Daerah (OPD)</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih Organisasi Perangkat Daerah yang akan mengelola nota pemesanan barang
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
                        Tampilkan seluruh nota pemesanan barang di bawah OPD induk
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

        {/* TAHAP 3: DAFTAR PEMESANAN */}
        {currentStep === 3 && selectedOpd && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-[#88131A]" />
                  <span>Tahap 3: Daftar Nota Pemesanan</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar dokumen Nota Pemesanan Barang yang sudah dibuat.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#88131A] hover:opacity-95 text-xs font-bold text-white shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Nota Pemesanan</span>
                </button>
              </div>
            </div>

            {/* Filter Daftar */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center text-xs">
              <select
                value={filterJenis}
                onChange={(e) => setFilterJenis(e.target.value as "ALL" | JnsBelanja)}
                className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 font-semibold"
              >
                <option value="ALL">Semua Jenis Belanja</option>
                <option value="PERSEDIAAN">PERSEDIAAN</option>
                <option value="MODAL">MODAL</option>
              </select>
              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && fetchList()}
                  placeholder="Cari nomor pemesanan, sub kegiatan, atau rekening..."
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
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold">
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-10">No</th>
                    <th className="border-b border-slate-200 px-3 py-3 text-left">No. Pemesanan</th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-24">Tanggal</th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-28">
                      Jenis Belanja
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-left">
                      Sub Kegiatan & Rekening
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-16">Item</th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-28">
                      Status
                    </th>
                    <th className="border-b border-slate-200 px-3 py-3 text-center w-28">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingList ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#88131A]" />
                        Memuat daftar Nota Pemesanan...
                      </td>
                    </tr>
                  ) : list.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        Belum ada Nota Pemesanan Barang.
                      </td>
                    </tr>
                  ) : (
                    list.map((r, idx) => {
                      const isLocked = Number(r.status ?? (r.isOrdered ? 1 : 0)) === 1;
                      return (
                      <tr key={r.id} className="hover:bg-slate-50 border-b border-slate-100">
                        <td className="px-3 py-2.5 text-center">{idx + 1}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-bold text-slate-900">{r.no_pemesanan}</div>
                          {r.keterangan && (
                            <div className="text-[11px] text-slate-500 line-clamp-1">
                              {r.keterangan}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono">{r.tgl_pemesanan}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.jns_belanja === "PERSEDIAAN"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-blue-100 text-blue-800"
                              }`}
                          >
                            {r.jns_belanja}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-800">
                            {r.kd_sub_kegiatan} - {r.nm_sub_kegiatan}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {r.kd_rek6} - {r.nm_rek6}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center font-mono">{r.jumlah_item}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${isLocked
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                              }`}
                          >
                            {isLocked ? "Sudah Diorder" : "Belum Diorder"}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handlePrint(r.id)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                              title="Cetak"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => !isLocked && openEditForm(r.id)}
                              className={`p-1.5 rounded-lg ${isLocked
                                  ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                                  : "bg-amber-50 hover:bg-amber-100 text-amber-800 cursor-pointer"
                                }`}
                              title={isLocked ? "Terkunci: Nota pemesanan sudah diorder" : "Edit"}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isLocked}
                              onClick={() => !isLocked && handleDelete(r.id, r.no_pemesanan)}
                              className={`p-1.5 rounded-lg ${isLocked
                                  ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                                  : "bg-red-50 hover:bg-red-100 text-red-700 cursor-pointer"
                                }`}
                              title={isLocked ? "Terkunci: Nota pemesanan sudah diorder" : "Hapus"}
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

        {/* TAHAP 4: FORM PENGISIAN NOTA PEMESANAN (seragam dengan Form Kuitansi) */}
        {currentStep === 4 && selectedOpd && (
          <form onSubmit={handleSubmitForm} className="space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#88131A]" />
                  <span>
                    {editId
                      ? "Ubah Dokumen Nota Pemesanan Barang"
                      : "Formulir Pembuatan Nota Pemesanan Barang"}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Kembali ke Daftar Pemesanan
                </button>
              </div>

              {/* 1. INFORMASI DOKUMEN & JENIS BELANJA */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <FileText className="w-4 h-4 text-[#88131A]" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                    1. Informasi Dokumen & Jenis Belanja
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      No. Pemesanan
                    </label>
                    <input
                      type="text"
                      required
                      value={noPemesanan}
                      onChange={(e) => setNoPemesanan(e.target.value)}
                      placeholder="Otomatis / isi nomor"
                      className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      No. RUP
                    </label>
                    <input
                      type="text"
                      value={noRup}
                      onChange={(e) => setNoRup(e.target.value)}
                      placeholder="Contoh: 68687128"
                      className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Tanggal Pemesanan <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={tglPemesanan}
                      onChange={(e) => setTglPemesanan(e.target.value)}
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
                      <Wallet className="w-3.5 h-3.5 text-slate-400" />
                      Jenis Belanja <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formJenis}
                      onChange={(e) => {
                        setFormJenis(e.target.value as JnsBelanja);
                        setFormRek("");
                        setDetails([]);
                      }}
                      className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:outline-none"
                    >
                      <option value="PERSEDIAAN">PERSEDIAAN</option>
                      <option value="MODAL">MODAL</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Sub Kegiatan {!isSuperadmin && "(Penugasan PPTK)"}{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <SearchableSelect
                      options={subKegSelectOptions}
                      value={formSubKeg}
                      onChange={(val) => {
                        setFormSubKeg(val);
                        setFormRek("");
                        setDetails([]);
                      }}
                      placeholder={
                        subKegSelectOptions.length === 0
                          ? "Tidak ada sub kegiatan yang ditugaskan"
                          : "-- Pilih Sub Kegiatan --"
                      }
                      allowClear={false}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Rekening Belanja <span className="text-rose-500">*</span>
                    </label>
                    <SearchableSelect
                      options={rekSelectOptions}
                      value={formRek}
                      onChange={(val) => {
                        setFormRek(val);
                        setDetails([]);
                      }}
                      placeholder={
                        !formSubKeg
                          ? "Pilih Sub Kegiatan terlebih dahulu"
                          : rekSelectOptions.length === 0
                            ? `Tidak ada rekening`
                            : "-- Pilih Rekening Belanja --"
                      }
                      disabled={!formSubKeg}
                      allowClear={false}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Tujuan Surat <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formTujuan}
                      onChange={(e) => setFormTujuan(e.target.value as TujuanPemesanan)}
                      className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white focus:outline-none"
                    >
                      <option value="PEJABAT PEMBUAT KOMITMEN">PEJABAT PEMBUAT KOMITMEN</option>
                      <option value="PEJABAT PENGADAAN">PEJABAT PENGADAAN</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Dari <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formDari}
                      onChange={(e) => setFormDari(e.target.value)}
                      placeholder="Contoh: Bidang Pendapatan / Unit Kerja"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Keterangan / Perihal
                  </label>
                  <textarea
                    rows={2}
                    value={formKeterangan}
                    onChange={(e) => setFormKeterangan(e.target.value)}
                    placeholder="Keterangan / keperluan pemesanan barang..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* 2. RINCIAN BARANG (TRDPO) */}
              <div className="space-y-4 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#88131A]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      2. Rincian Barang Pemesanan
                    </h3>
                    {formRek && (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                        Sisa Pagu Rekening: Rp {formatRp(sisaPaguRekening)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={openBarangDialog}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Rincian Barang</span>
                  </button>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-bold">
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-10">
                          No
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-left w-36">
                          Kode Barang
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-left">
                          Nama Barang
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-28">
                          Sisa Vol / Angg.
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-28">
                          Jumlah
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-24">
                          Satuan
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-right w-36">
                          Harga (Rp)
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-right w-36">
                          Total (Rp)
                        </th>
                        <th className="border-b border-slate-200 px-3 py-2.5 text-center w-16">
                          Hapus
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-10 text-center text-slate-400">
                            Belum ada rincian barang. Klik{" "}
                            <span className="font-bold text-emerald-700">
                              Tambah Rincian Barang
                            </span>{" "}
                            untuk memilih barang dari DPA atau SSH.
                          </td>
                        </tr>
                      ) : (
                        details.map((d, idx) => (
                          <tr
                            key={d.trdpoId || d.sshId || idx}
                            className="border-b border-slate-100"
                          >
                            <td className="px-3 py-2 text-center">{idx + 1}</td>
                            <td className="px-3 py-2 font-mono">
                              <div>{d.kd_barang}</div>
                              <span
                                className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${d.sumber === "SSH"
                                  ? "bg-indigo-100 text-indigo-800"
                                  : d.isPaketMode
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                                  }`}
                              >
                                {d.sumber === "SSH"
                                  ? "SSH"
                                  : d.isPaketMode
                                    ? "PAKET/SET/THN"
                                    : "DPA"}
                              </span>
                            </td>
                            <td className="px-3 py-2 font-medium">{d.nm_barang}</td>
                            <td className="px-3 py-2 text-center font-mono text-slate-600">
                              {d.sumber === "SSH" ? (
                                <span className="text-[11px]">Sisa Pagu</span>
                              ) : d.isPaketMode ? (
                                <span className="text-[11px] font-bold text-emerald-700">
                                  Rp {formatRp(d.sisaAnggaran)}
                                </span>
                              ) : (
                                d.sisaVolume
                              )}
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                step="any"
                                min={0.01}
                                max={
                                  d.sumber === "TRDPO" && !d.isPaketMode
                                    ? d.sisaVolume
                                    : undefined
                                }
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
                            <td className="px-3 py-2 text-center bg-slate-50 text-slate-700">
                              {d.satuan}
                            </td>
                            <td className="px-3 py-2 text-right font-mono bg-slate-50 text-slate-700">
                              {d.isPaketMode ? (
                                <input
                                  type="number"
                                  step="any"
                                  min={1}
                                  value={d.harga}
                                  onChange={(e) => {
                                    const h = Number(e.target.value);
                                    setDetails((prev) =>
                                      prev.map((row, i) =>
                                        i === idx ? { ...row, harga: h } : row
                                      )
                                    );
                                  }}
                                  className="w-full px-2 py-1 border border-slate-300 rounded-lg text-right font-mono bg-white"
                                />
                              ) : (
                                formatRp(d.harga)
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-bold text-slate-900">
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
                            GRAND TOTAL PEMESANAN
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

              {/* Footer Submit */}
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
                  <span>Simpan Nota Pemesanan</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* FORM DIALOG DAFTAR RINCIAN BARANG (TRDPO) */}
        {barangDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 sm:p-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#88131A]" />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Tambah Rincian Barang Pemesanan
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Sisa Pagu Rekening:{" "}
                      <strong className="text-emerald-700">
                        Rp {formatRp(sisaPaguRekening)}
                      </strong>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-200/70 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setDialogTab("TRDPO");
                        setDialogError(null);
                      }}
                      className={`px-3 py-1 rounded-lg font-bold cursor-pointer transition ${dialogTab === "TRDPO"
                        ? "bg-white text-[#5E0E14] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      Dari DPA
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDialogTab("SSH");
                        setDialogError(null);
                        if (sshItems.length === 0) loadSshList(sshSearch);
                      }}
                      className={`px-3 py-1 rounded-lg font-bold cursor-pointer transition ${dialogTab === "SSH"
                        ? "bg-white text-[#5E0E14] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                      Langsung dari SSH
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBarangDialogOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="px-5 pt-3.5 pb-2 space-y-2.5 text-xs">
                {dialogError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{dialogError}</span>
                  </div>
                )}

                {dialogTab === "TRDPO" ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <input
                      type="text"
                      value={dialogSearch}
                      onChange={(e) => setDialogSearch(e.target.value)}
                      placeholder="Cari kode barang atau nama barang DPA..."
                      className="w-full sm:w-80 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-500">
                      Menampilkan {filteredDialogTrdpo.length} dari {trdpoItems.length} barang DPA
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={sshSearch}
                        onChange={(e) => setSshSearch(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && loadSshList(sshSearch)}
                        placeholder="Cari kode / uraian / spesifikasi SSH..."
                        className="w-full sm:w-80 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => loadSshList(sshSearch)}
                        className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Cari SSH</span>
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-500">
                      Menampilkan {sshItems.length} item Standar Harga (maks. 60 per pencarian)
                    </span>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-auto px-5 pb-4">
                {dialogTab === "TRDPO" ? (
                  <table className="w-full text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-100 text-slate-700 z-10">
                      <tr>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-10">
                          No
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left w-28">
                          Kode Barang
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left">
                          Nama Barang / Uraian
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-28">
                          Sisa Vol / Angg.
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-20">
                          Satuan
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right w-32">
                          Harga (Rp)
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                          Jumlah
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDialogTrdpo.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400">
                            Tidak ada rincian barang di TRDPO untuk rekening ini.
                          </td>
                        </tr>
                      ) : (
                        filteredDialogTrdpo.map((item, idx) => {
                          const alreadyAdded = details.some((d) => d.trdpoId === item.trdpoId);
                          const isHabis = item.isPaketMode
                            ? item.sisaAnggaran <= 0
                            : item.sisaVolume <= 0;
                          return (
                            <tr key={item.trdpoId} className="hover:bg-slate-50">
                              <td className="border border-slate-200 px-2.5 py-1.5 text-center">
                                {idx + 1}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 font-mono">
                                {item.kd_barang}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 font-medium">
                                <div>{item.nm_barang}</div>
                                {item.isPaketMode && (
                                  <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                                    PAKET/SET/THN (Bisa dipilih berkali-kali sesuai sisa anggaran)
                                  </span>
                                )}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 text-center font-mono font-bold text-emerald-700">
                                {item.isPaketMode
                                  ? `Rp ${formatRp(item.sisaAnggaran)}`
                                  : `${item.sisaVolume} / ${item.volumeAnggaran}`}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 text-center">
                                {item.satuan}
                              </td>
                              <td className="border border-slate-200 px-2 py-1.5 text-right font-mono">
                                {item.isPaketMode ? (
                                  <input
                                    type="number"
                                    step="any"
                                    min={1}
                                    disabled={alreadyAdded || isHabis}
                                    value={dialogPriceMap[item.trdpoId] ?? item.harga}
                                    onChange={(e) =>
                                      setDialogPriceMap((prev) => ({
                                        ...prev,
                                        [item.trdpoId]: Number(e.target.value),
                                      }))
                                    }
                                    className="w-full px-2 py-1 border border-slate-300 rounded-lg text-right font-mono disabled:bg-slate-100"
                                  />
                                ) : (
                                  formatRp(item.harga)
                                )}
                              </td>
                              <td className="border border-slate-200 px-2 py-1.5">
                                <input
                                  type="number"
                                  step="any"
                                  min={0.01}
                                  max={item.isPaketMode ? undefined : item.sisaVolume}
                                  disabled={alreadyAdded || isHabis}
                                  value={dialogQtyMap[item.trdpoId] ?? 1}
                                  onChange={(e) =>
                                    setDialogQtyMap((prev) => ({
                                      ...prev,
                                      [item.trdpoId]: Number(e.target.value),
                                    }))
                                  }
                                  className="w-full px-2 py-1 border border-slate-300 rounded-lg text-right font-mono disabled:bg-slate-100"
                                />
                              </td>
                              <td className="border border-slate-200 px-2 py-1.5 text-center">
                                {alreadyAdded ? (
                                  <span className="inline-block px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                                    Terpilih
                                  </span>
                                ) : isHabis ? (
                                  <span className="inline-block px-2 py-1 rounded-lg bg-slate-100 text-slate-400 font-semibold text-[10px]">
                                    Habis
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleAddBarangFromDialog(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Pilih</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-100 text-slate-700 z-10">
                      <tr>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-10">
                          No
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-16">
                          Jenis
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left w-36">
                          Kode Barang
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-left">
                          Uraian & Spesifikasi Barang (SSH)
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                          Satuan
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-right w-32">
                          Harga (Rp)
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                          Jumlah
                        </th>
                        <th className="border border-slate-200 px-2.5 py-2 text-center w-24">
                          Aksi
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {loadingSsh ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-500">
                            <RefreshCw className="w-4 h-4 animate-spin mx-auto mb-1 text-[#88131A]" />
                            Memuat data Standar Harga...
                          </td>
                        </tr>
                      ) : sshItems.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400">
                            Tidak ada item Standar Harga yang cocok.
                          </td>
                        </tr>
                      ) : (
                        sshItems.map((item, idx) => {
                          const alreadyAdded = details.some((d) => d.sshId === item.sshId);
                          return (
                            <tr key={item.sshId} className="hover:bg-slate-50">
                              <td className="border border-slate-200 px-2.5 py-1.5 text-center">
                                {idx + 1}
                              </td>
                              <td className="border border-slate-200 px-2 py-1.5 text-center">
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 font-bold text-[10px]">
                                  {item.jenis}
                                </span>
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 font-mono">
                                {item.kd_barang}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 font-medium">
                                {item.nm_barang}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 text-center">
                                {item.satuan}
                              </td>
                              <td className="border border-slate-200 px-2.5 py-1.5 text-right font-mono">
                                {formatRp(item.harga)}
                              </td>
                              <td className="border border-slate-200 px-2 py-1.5">
                                <input
                                  type="number"
                                  step="any"
                                  min={0.01}
                                  disabled={alreadyAdded}
                                  value={sshQtyMap[item.sshId] ?? 1}
                                  onChange={(e) =>
                                    setSshQtyMap((prev) => ({
                                      ...prev,
                                      [item.sshId]: Number(e.target.value),
                                    }))
                                  }
                                  className="w-full px-2 py-1 border border-slate-300 rounded-lg text-right font-mono disabled:bg-slate-100"
                                />
                              </td>
                              <td className="border border-slate-200 px-2 py-1.5 text-center">
                                {alreadyAdded ? (
                                  <span className="inline-block px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                                    Terpilih
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleAddSshFromDialog(item)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Pilih</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Total barang dipilih: <strong className="text-slate-800">{details.length}</strong> item
                </span>
                <button
                  type="button"
                  onClick={() => setBarangDialogOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL PRATINJAU DOKUMEN NOTA DINAS (seragam dengan KwitansiView) */}
      {showPrintModal && printData && (() => {
        const tglFormatted = printData.tgl_pemesanan
          ? new Date(`${printData.tgl_pemesanan}T00:00:00`).toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })
          : "-";
        const pagu = Number(printData.paguAnggaran || 0);
        const paguStr = new Intl.NumberFormat("id-ID", {
          maximumFractionDigits: 0,
        }).format(pagu);
        const terbilangStr = terbilang(pagu);
        const terbilangCap =
          terbilangStr.charAt(0).toUpperCase() + terbilangStr.slice(1) + " rupiah";

        const handleCetakSekarang = () => {
          const el = document.getElementById("nota-dinas-print-area");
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

          doc.open();
          doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <base href="${window.location.origin}/" />
  <title>Nota Dinas - ${printData.no_pemesanan || ""}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm 16mm; }
    * { box-sizing: border-box; }
    body { font-family: "Times New Roman", Georgia, serif; color: #000; background: #fff; margin: 0; padding: 0; font-size: 10pt; line-height: 1.35; }
    .flex { display: flex; }
    .items-center { align-items: center; }
    .justify-end { justify-content: flex-end; }
    .flex-1 { flex: 1; }
    .shrink-0 { flex-shrink: 0; }
    .gap-4 { gap: 16px; }
    .text-center { text-align: center; }
    .font-bold { font-weight: 700; }
    .italic { font-style: italic; }
    .underline { text-decoration: underline; }
    .uppercase { text-transform: uppercase; }
    .w-full { width: 100%; }
    .w-14 { width: 56px; }
    .w-32 { width: 128px; }
    .w-36 { width: 144px; }
    .w-3 { width: 12px; }
    .w-10 { width: 40px; }
    .w-24 { width: 96px; }
    .w-28 { width: 112px; }
    .w-64 { width: 256px; }
    .h-auto { height: auto; }
    .h-14 { height: 56px; }
    .pb-2 { padding-bottom: 8px; }
    .mb-2 { margin-bottom: 8px; }
    .mb-3 { margin-bottom: 12px; }
    .mb-6 { margin-bottom: 24px; }
    .my-2\\.5 { margin-top: 10px; margin-bottom: 10px; }
    .my-3 { margin-top: 12px; margin-bottom: 12px; }
    .mt-0\\.5 { margin-top: 2px; }
    .mt-6 { margin-top: 24px; }
    .py-0\\.5 { padding-top: 2px; padding-bottom: 2px; }
    .py-1 { padding-top: 4px; padding-bottom: 4px; }
    .py-1\\.5 { padding-top: 6px; padding-bottom: 6px; }
    .px-2 { padding-left: 8px; padding-right: 8px; }
    .align-top { vertical-align: top; }
    .border-b-\\[3px\\] { border-bottom: 3px solid #000; }
    .border-b-2 { border-bottom: 2px solid #000; }
    .border-black { border-color: #000; }
    table { border-collapse: collapse; }
    .border { border: 1px solid #000; }
    .text-\\[11\\.5px\\] { font-size: 9pt; }
    .text-\\[12px\\] { font-size: 9.5pt; }
    .text-\\[13px\\] { font-size: 10.5pt; }
    .text-\\[15px\\] { font-size: 12pt; }
    .text-\\[16px\\] { font-size: 12.5pt; }
  </style>
</head>
<body>${el.innerHTML}</body>
</html>`);
          doc.close();

          const win = iframe.contentWindow;
          if (!win) return;
          setTimeout(() => {
            win.focus();
            win.print();
            setTimeout(() => {
              if (document.body.contains(iframe)) {
                document.body.removeChild(iframe);
              }
            }, 1000);
          }, 250);
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print:static print:inset-auto print:bg-white print:p-0 print:block">
            <style>{`
              @media print {
                @page { size: A4 portrait; margin: 14mm 16mm; }
                body { background: #fff !important; }
                body * { visibility: hidden !important; }
                #nota-dinas-print-area, #nota-dinas-print-area * { visibility: visible !important; }
                #nota-dinas-print-area {
                  position: fixed !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  background: #fff !important;
                }
              }
            `}</style>
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden print:shadow-none print:max-w-none print:max-h-none print:rounded-none">
              <div className="px-6 py-3 border-b border-gray-100 flex items-center justify-between bg-slate-50 print:hidden">
                <div className="flex items-center gap-2">
                  <Printer className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-sm font-bold text-gray-900">
                    Pratinjau Dokumen Nota Dinas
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

              {/* Print Content Area */}
              <div
                id="nota-dinas-print-area"
                className="p-8 overflow-y-auto print:p-0 font-serif text-[12px] leading-snug text-black bg-white"
              >
                {/* Kop Surat */}
                <div className="flex items-center gap-4 border-b-[3px] border-black pb-2 mb-3">
                  <img
                    src="/logo_tapsel.png"
                    alt="Logo Tapanuli Selatan"
                    className="w-14 h-auto object-contain shrink-0"
                  />
                  <div className="flex-1 text-center">
                    <div className="text-[13px] font-bold uppercase tracking-wide">
                      PEMERINTAH KABUPATEN TAPANULI SELATAN
                    </div>
                    <div className="text-[16px] font-bold uppercase leading-tight">
                      {printData.nm_skpd}
                    </div>
                    <div className="text-[12px] font-bold uppercase mt-0.5">
                      TAHUN ANGGARAN {printData.tahunAnggaran}
                    </div>
                  </div>
                </div>

                {/* Judul */}
                <div className="text-center text-[15px] font-bold underline tracking-wide my-3">
                  NOTA DINAS
                </div>

                {/* Metadata Surat */}
                <table className="w-full text-[12px] mb-2">
                  <tbody>
                    <tr>
                      <td className="w-32 py-0.5 align-top">Kepada</td>
                      <td className="w-3 py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        Yth.{" "}
                        {printData.tujuan === "PEJABAT PENGADAAN"
                          ? "Pejabat Pengadaan"
                          : "Pejabat Pembuat Komitmen"}{" "}
                        {printData.nm_skpd}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Dari</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {printData.dari || printData.nm_unit || printData.nm_skpd}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Tanggal</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">{tglFormatted}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Nomor</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">{printData.no_pemesanan}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Perihal</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {printData.keterangan || printData.nm_rek6}
                      </td>
                    </tr>
                  </tbody>
                </table>

                <div className="border-b-2 border-black my-2.5" />

                <p className="mb-2">
                  Berdasarkan Rencana Umum Pengadaan {printData.nm_skpd} untuk pelaksanaan kegiatan :
                </p>

                <table className="w-full text-[12px] mb-3">
                  <tbody>
                    <tr>
                      <td className="w-36 py-0.5 align-top">Program</td>
                      <td className="w-3 py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {printData.kd_program
                          ? `${printData.kd_program} - ${printData.nm_program}`
                          : "-"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Kegiatan</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {printData.kd_kegiatan
                          ? `${printData.kd_kegiatan} - ${printData.nm_kegiatan}`
                          : "-"}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Sub Kegiatan</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {printData.kd_sub_kegiatan} - {printData.nm_sub_kegiatan}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Pagu Anggaran</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        <div className="font-bold">Rp. {paguStr}</div>
                        <div className="italic">({terbilangCap})</div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Rekening Belanja</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">
                        {printData.kd_rek6} - {printData.nm_rek6}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">No. DPA SKPD/PPKD</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">-</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 align-top">Tahun Anggaran</td>
                      <td className="py-0.5 align-top">:</td>
                      <td className="py-0.5">{printData.tahunAnggaran}</td>
                    </tr>
                  </tbody>
                </table>

                <p className="mb-2">
                  Bersama ini kami ajukan kebutuhan Barang/Jasa untuk pengadaan sebagai berikut :
                </p>

                <table className="w-full border-collapse text-[11.5px] mb-3">
                  <thead>
                    <tr>
                      <th className="border border-black px-2 py-1.5 text-center w-10">
                        NO.
                      </th>
                      <th className="border border-black px-2 py-1.5 text-center">
                        URAIAN DAN
                        <br />
                        SPESIFIKASI PEKERJAAN
                      </th>
                      <th className="border border-black px-2 py-1.5 text-center w-24">
                        KUANTITAS
                      </th>
                      <th className="border border-black px-2 py-1.5 text-center w-24">
                        SATUAN
                      </th>
                      <th className="border border-black px-2 py-1.5 text-center w-28">
                        NOMOR
                        <br />
                        RUP
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(printData.details || []).map((it: any, i: number) => (
                      <tr key={it.id || i}>
                        <td className="border border-black px-2 py-1 text-center">
                          {i + 1}
                        </td>
                        <td className="border border-black px-2 py-1">
                          {it.nm_barang}
                        </td>
                        <td className="border border-black px-2 py-1 text-center">
                          {it.jumlah}
                        </td>
                        <td className="border border-black px-2 py-1 text-center">
                          {it.satuan}
                        </td>
                        <td className="border border-black px-2 py-1 text-center">
                          {printData.no_rup || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <p className="mb-6">
                  Demikian disampaikan, mohon kiranya berkenan untuk menyetujui kebutuhan pengadaan ini dan atas kesediaannya kami ucapkan terimakasih.
                </p>

                <div className="flex justify-end mt-6">
                  <div className="w-64 text-center">
                    <div className="font-bold">
                      PEJABAT PELAKSANA TEKNIS KEGIATAN
                    </div>
                    <div className="h-14" />
                    <div className="font-bold">
                      {printData.pptkNama || "........................................"}
                    </div>
                    <div>NIP. {printData.pptkNip || "-"}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
