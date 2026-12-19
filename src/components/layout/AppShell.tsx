"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  Building2,
  GitBranch,
  BookOpen,
  Layers,
  FolderKanban,
  ListChecks,
  Wallet,
  Tags,
  UploadCloud,
  Users,
  Shield,
  History,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Bell,
  UserCircle2,
  Grid,
  Menu,
  WalletCards,
  FileCheck2,
  CalendarDays,
  FileText,
  Printer,
  BookOpenText,
  FileSpreadsheet,
  Coins,
  Landmark,
  Receipt,
  Database,
  KeyRound,
  Eye,
  EyeOff,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { SessionPayload } from "@/lib/session";

interface TahunAnggaranOption {
  id: string;
  tahun: number;
  nama: string;
  tahapAktif: string;
  status: string;
}

interface AppShellProps {
  session: SessionPayload;
  tahunList: TahunAnggaranOption[];
  activeTahun: TahunAnggaranOption;
  children: React.ReactNode;
}

const PAGE_TITLES: Record<string, string> = {
  "/dashboard": "RINGKASAN & REALISASI PENGANGGARAN DAERAH",
  "/master/rekening": "MASTER REKENING",
  "/master/opd": "MASTER PERANGKAT DAERAH / OPD",
  "/master/unit": "MASTER UNIT KERJA / SUB-UNIT",
  "/master/bank": "MASTER BANK",
  "/master/program": "MASTER PROGRAM",
  "/master/kegiatan": "MASTER KEGIATAN ",
  "/master/subkegiatan": "MASTER SUB KEGIATAN",
  "/master/sumber-dana": "MASTER SUMBER DANA",
  "/master/tahun-anggaran": "MASTER TAHUN ANGGARAN",
  "/master/standar-harga": "MASTER STANDAR HARGA (SSH / SBU / HSPK / ASB)",
  "/master/import": "IMPORT & VALIDASI MASTER DATA",
  "/perencanaan/plafond": "PLAFOND ANGGARAN OPD & UNIT KERJA",
  "/perencanaan/rka": "RENCANA KERJA & ANGGARAN (RKA-SKPD)",
  "/perencanaan/rka-skpd": "RENCANA KERJA DAN ANGGARAN SATUAN KERJA PERANGKAT DAERAH (RKA-SKPD)",
  "/perencanaan/dpa-skpd": "DOKUMEN PELAKSANAAN ANGGARAN SATUAN KERJA PERANGKAT DAERAH (DPA-SKPD)",
  "/perencanaan/anggaran-kas": "ANGGARAN KAS BELANJA OPD",
  "/perencanaan/spd": "SURAT PENYEDIAAN DANA (SPD)",
  "/perencanaan/cetak-dokumen": "CETAK DOKUMEN ANGGARAN (PERMENDAGRI NO. 17 TAHUN 2026)",
  "/penatausahaan/pengaturan": "PENETAPAN BESARAN UANG PERSEDIAAN (UP & UP-KKPD)",
  "/penatausahaan/pengajuan/kuitansi": "PENGAJUAN KUITANSI",
  "/penatausahaan/pengajuan/upload-transfer": "UPLOAD TRANSFER (MULTI TRANSFER)",
  "/penatausahaan/pengajuan/register-kuitansi": "REGISTER KUITANSI",
  "/penatausahaan/pengajuan/penerima": "DATA PENERIMA",
  "/penatausahaan/pengajuan/nota-pemesanan": "NOTA PEMESANAN BARANG",
  "/penatausahaan/pengajuan/pengadaan": "PENGADAAN BARANG (PERSEDIAAN & MODAL)",
  "/penatausahaan/spp/up": "SURAT PERMINTAAN PEMBAYARAN - UANG PERSEDIAAN (SPP-UP)",
  "/penatausahaan/spp/gu": "SURAT PERMINTAAN PEMBAYARAN - GANTI UANG (SPP-GU)",
  "/penatausahaan/spp/gu-nihil": "SURAT PERMINTAAN PEMBAYARAN - GU NIHIL (SPP-GU NIHIL)",
  "/penatausahaan/spp/tu": "SURAT PERMINTAAN PEMBAYARAN - TAMBAH UANG (SPP-TU)",
  "/penatausahaan/spp/tu-nihil": "SURAT PERMINTAAN PEMBAYARAN - TU NIHIL (SPP-TU NIHIL)",
  "/penatausahaan/spp/ls-gaji": "SURAT PERMINTAAN PEMBAYARAN - LS GAJI & TUNJANGAN (SPP-LS GAJI)",
  "/penatausahaan/spp/ls-barang-jasa": "SURAT PERMINTAAN PEMBAYARAN - LS BARANG & JASA (SPP-LS BARJAS)",
  "/penatausahaan/spp/up-kkpd": "SURAT PERMINTAAN PEMBAYARAN - UP KKPD (SPP-UP KKPD)",
  "/penatausahaan/spp/gu-kkpd": "SURAT PERMINTAAN PEMBAYARAN - GU KKPD (SPP-GU KKPD)",
  "/penatausahaan/spp/register": "BUKU REGISTER SURAT PERMINTAAN PEMBAYARAN (REGISTER SPP)",
  "/penatausahaan/sp3b": "SURAT PERMINTAAN PENGESAHAN PENDAPATAN DAN BELANJA (SP3B)",
  "/penatausahaan/spm": "PEMBUATAN SURAT PERINTAH MEMBAYAR (SPM)",
  "/penatausahaan/spm/pembuatan": "PEMBUATAN SURAT PERINTAH MEMBAYAR (SPM)",
  "/penatausahaan/spm/pemeriksaan": "PEMERIKSAAN SURAT PERINTAH MEMBAYAR (SPM)",
  "/penatausahaan/spm/verifikasi": "VERIFIKASI SURAT PERINTAH MEMBAYAR (SPM)",
  "/penatausahaan/spm/persetujuan": "PERSETUJUAN SURAT PERINTAH MEMBAYAR (SPM)",
  "/penatausahaan/spm/register": "BUKU REGISTER SURAT PERINTAH MEMBAYAR (REGISTER SPM)",
  "/penatausahaan/spm/up": "SURAT PERINTAH MEMBAYAR - UANG PERSEDIAAN (SPM-UP)",
  "/penatausahaan/spm/gu": "SURAT PERINTAH MEMBAYAR - GANTI UANG (SPM-GU)",
  "/penatausahaan/spm/tu": "SURAT PERINTAH MEMBAYAR - TAMBAH UANG (SPM-TU)",
  "/penatausahaan/spm/ls-gaji": "SURAT PERINTAH MEMBAYAR - LS GAJI & TUNJANGAN (SPM-LS GAJI)",
  "/penatausahaan/spm/ls-barang-jasa": "SURAT PERINTAH MEMBAYAR - LS BARANG & JASA (SPM-LS BARJAS)",
  "/penatausahaan/spm/up-kkpd": "SURAT PERINTAH MEMBAYAR - UP KKPD (SPM-UP KKPD)",
  "/penatausahaan/spm/gu-kkpd": "SURAT PERINTAH MEMBAYAR - GU KKPD (SPM-GU KKPD)",
  "/penatausahaan/sp2d": "PEMBUATAN SURAT PERINTAH PENCAIRAN DANA (SP2D)",
  "/penatausahaan/sp2d/pembuatan": "PEMBUATAN SURAT PERINTAH PENCAIRAN DANA (SP2D)",
  "/penatausahaan/sp2d/verifikasi": "VERIFIKASI & PENGESAHAN DOKUMEN SP2D",
  "/penatausahaan/sp2d/register": "BUKU REGISTER SURAT PERINTAH PENCAIRAN DANA (REGISTER SP2D)",
  "/penatausahaan/sp2d/monitoring": "MONITORING PENCAIRAN DANA SP2D (BANK RKUD)",
  "/penatausahaan/spb/pembuatan": "PEMBUATAN SURAT PENGESAHAN BELANJA (SPB)",
  "/penatausahaan/spb/register": "BUKU REGISTER SURAT PENGESAHAN BELANJA (REGISTER SPB)",
  "/penatausahaan/bud": "BENDAHARA UMUM DAERAH (BUD)",
  "/penatausahaan/bud/penerimaan": "PENERIMAAN KAS DAERAH (BUD)",
  "/penatausahaan/bud/pengeluaran": "PENGELUARAN DAERAH (DAFTAR SP2D CAIR)",
  "/penatausahaan/bud/bku": "BUKU KAS UMUM DAERAH (BKU KASDA)",
  "/penatausahaan/bud/saldo-kasda": "SALDO KASDA (BENDAHARA UMUM DAERAH)",
  "/penatausahaan/bud/dth-rth": "DAFTAR & REKAPITULASI TRANSAKSI HARIAN (DTH & RTH)",
  "/penatausahaan/bud/rekap-penerimaan": "REKAPITULASI PENERIMAAN DAERAH",
  "/penatausahaan/bud/rekap-pengeluaran": "REKAPITULASI PENGELUARAN DAERAH",
  "/penatausahaan/bendahara-penerimaan": "BENDAHARA PENERIMAAN",
  "/penatausahaan/bendahara-penerimaan/penetapan": "PENETAPAN (BENDAHARA PENERIMAAN)",
  "/penatausahaan/bendahara-penerimaan/penerimaan": "PENERIMAAN (BENDAHARA PENERIMAAN)",
  "/akuntansi/posting-jurnal/penetapan": "POSTING JURNAL PENETAPAN",
  "/akuntansi/posting-jurnal/penerimaan": "POSTING JURNAL PENERIMAAN",
  "/akuntansi/posting-jurnal/sp2d": "POSTING JURNAL SP2D",
  "/akuntansi/posting-jurnal/spb": "POSTING JURNAL SPB (SURAT PENGESAHAN BELANJA)",
  "/akuntansi/posting-jurnal/spj": "POSTING JURNAL SPJ UP/GU/TU",
  "/akuntansi/posting-jurnal/setor-sisa-kas": "POSTING JURNAL SETOR SISA KAS / PENGEMBALIAN",
  "/akuntansi/posting-jurnal/penerimaan-barang": "POSTING JURNAL PENERIMAAN BARANG",
  "/akuntansi/posting-jurnal/penerimaan-aset": "POSTING JURNAL PENERIMAAN ASET",
  "/akuntansi/jurnal-penyesuaian": "JURNAL PENYESUAIAN",
  "/akuntansi/buku-besar": "BUKU BESAR",
  "/akuntansi/saldo-awal": "INPUT SALDO AWAL",
  "/akuntansi/neraca-saldo": "NERACA SALDO",
  "/akuntansi/laporan-keuangan/lra": "LAPORAN REALISASI ANGGARAN (LRA)",
  "/akuntansi/laporan-keuangan/lo": "LAPORAN OPERASIONAL (LO)",
  "/akuntansi/laporan-keuangan/neraca": "NERACA",
  "/penatausahaan/bendahara-pengeluaran": "BENDAHARA PENGELUARAN",
  "/penatausahaan/bendahara-pengeluaran/pembukuan-sp2d": "PEMBUKUAN SP2D",
  "/penatausahaan/bendahara-pengeluaran/validasi-spj": "VALIDASI SPJ",
  "/penatausahaan/bendahara-pengeluaran/validasi-transfer-multi": "VALIDASI TRANSFER MULTI",
  "/penatausahaan/bendahara-pengeluaran/pembukuan-spj": "PEMBUKUAN SPJ",
  "/penatausahaan/bendahara-pengeluaran/penerimaan-potongan": "PENERIMAAN POTONGAN",
  "/penatausahaan/bendahara-pengeluaran/penyetoran-potongan": "PENYETORAN POTONGAN",
  "/penatausahaan/bendahara-pengeluaran/setor-sisa-kas": "SETOR SISA KAS (UP/GU/TU)",
  "/penatausahaan/bendahara-pengeluaran/pengembalian": "PENGEMBALIAN",
  "/penatausahaan/bendahara-pengeluaran/penerbitan-sts": "PENERBITAN STS",
  "/penatausahaan/bendahara-pengeluaran/rekal-transaksi": "REKAL TRANSAKSI",
  "/penatausahaan/bendahara-pengeluaran/lpj": "LAPORAN PERTANGGUNGJAWABAN (LPJ)",
  "/penatausahaan/bendahara-pengeluaran/lpj-kkpd": "LPJ-KKPD",
  "/admin/users": "DATA PEGAWAI / PENGGUNA & PENUGASAN OPD",
  "/admin/roles": "MANAJEMEN ROLE & HAK AKSES",
  "/admin/koneksi": "SETTING KONEKSI SERVER EKSTERNAL",
  "/admin/audit-log": "LAPORAN JEJAK AUDIT (AUDIT LOG)",
};

export default function AppShell({
  session,
  activeTahun,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  function getActiveGroupByPath(path: string): Record<string, boolean> {
    return {
      perencanaan: path.startsWith("/perencanaan"),
      penatausahaan: path.startsWith("/penatausahaan"),
      akuntansi: path.startsWith("/akuntansi"),
      pengaturan: path.startsWith("/admin"),
      masterRekeningOpd: [
        "/master/rekening",
        "/master/opd",
        "/master/unit",
        "/master/bank",
      ].some((p) => path.startsWith(p)),
      masterNomenklatur: [
        "/master/program",
        "/master/kegiatan",
        "/master/subkegiatan",
        "/master/sumber-dana",
      ].some((p) => path.startsWith(p)),
      masterReferensi: [
        "/master/tahun-anggaran",
        "/master/standar-harga",
        "/master/import",
      ].some((p) => path.startsWith(p)),
    };
  }

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    getActiveGroupByPath(pathname)
  );
  const [pengajuanDropdownOpen, setPengajuanDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/pengajuan")
  );
  const [sppDropdownOpen, setSppDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/spp")
  );
  const [spmDropdownOpen, setSpmDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/spm")
  );
  const [sp2dDropdownOpen, setSp2dDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/sp2d")
  );
  const [spbDropdownOpen, setSpbDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/spb")
  );
  const [budDropdownOpen, setBudDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/bud")
  );
  const [bendaharaDropdownOpen, setBendaharaDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/bendahara-pengeluaran")
  );
  const [bendaharaPenerimaanDropdownOpen, setBendaharaPenerimaanDropdownOpen] = useState(() =>
    pathname.startsWith("/penatausahaan/bendahara-penerimaan")
  );
  const [postingJurnalDropdownOpen, setPostingJurnalDropdownOpen] = useState(() =>
    pathname.startsWith("/akuntansi/posting-jurnal")
  );
  const [laporanKeuanganDropdownOpen, setLaporanKeuanganDropdownOpen] = useState(() =>
    pathname.startsWith("/akuntansi/laporan-keuangan/")
  );
  const [laporanKeuanganSkpdDropdownOpen, setLaporanKeuanganSkpdDropdownOpen] = useState(() =>
    pathname.startsWith("/akuntansi/laporan-keuangan-skpd")
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpenGroups(getActiveGroupByPath(pathname));
    if (pathname.startsWith("/penatausahaan/pengajuan")) {
      setPengajuanDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/spp")) {
      setSppDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/spm")) {
      setSpmDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/sp2d")) {
      setSp2dDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/spb")) {
      setSpbDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/bud")) {
      setBudDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/bendahara-pengeluaran")) {
      setBendaharaDropdownOpen(true);
    }
    if (pathname.startsWith("/penatausahaan/bendahara-penerimaan")) {
      setBendaharaPenerimaanDropdownOpen(true);
    }
    if (pathname.startsWith("/akuntansi/posting-jurnal")) {
      setPostingJurnalDropdownOpen(true);
    }
    if (pathname.startsWith("/akuntansi/laporan-keuangan/")) {
      setLaporanKeuanganDropdownOpen(true);
    }
    if (pathname.startsWith("/akuntansi/laporan-keuangan-skpd")) {
      setLaporanKeuanganSkpdDropdownOpen(true);
    }
  }, [pathname]);

  function toggleGroup(key: string) {
    setOpenGroups((prev) => ({
      perencanaan: false,
      penatausahaan: false,
      akuntansi: false,
      pengaturan: false,
      masterRekeningOpd: false,
      masterNomenklatur: false,
      masterReferensi: false,
      [key]: !prev[key],
    }));
  }

  const isSuperadmin =
    session.roleKode === "SUPERADMIN" || session.roleKode === "0";

  const can = (perm: string) =>
    isSuperadmin || session.permissions.includes(perm);

  // Daftar Menu Dinamis per Kelompok berdasarkan pemetaan Role & Hak Akses
  const perencanaanMenus = [
    {
      label: "Plafont OPD / Unit",
      href: "/perencanaan/plafond",
      icon: WalletCards,
      perm: "menu:perencanaan:plafond",
    },
    {
      label: "Rencana Kerja Anggaran",
      href: "/perencanaan/rka",
      icon: FileText,
      perm: "menu:perencanaan:rka",
    },
    {
      label: "Anggaran Kas",
      href: "/perencanaan/anggaran-kas",
      icon: CalendarDays,
      perm: "menu:perencanaan:anggaran-kas",
    },
    {
      label: "Surat Penyediaan Dana (SPD)",
      href: "/perencanaan/spd",
      icon: FileCheck2,
      perm: "menu:perencanaan:spd",
    },
    {
      label: "Cetak Dokumen Anggaran",
      href: "/perencanaan/cetak-dokumen",
      icon: Printer,
      perm: "menu:perencanaan:cetak-dokumen",
    },
    {
      label: "RKA SKPD",
      href: "/perencanaan/rka-skpd",
      icon: BookOpenText,
      perm: "menu:perencanaan:rka-skpd",
    },
    {
      label: "DPA SKPD",
      href: "/perencanaan/dpa-skpd",
      icon: FileSpreadsheet,
      perm: "menu:perencanaan:dpa-skpd",
    },
  ].filter(
    (m) =>
      can(m.perm) ||
      ((m.perm === "menu:perencanaan:cetak-dokumen" ||
        m.perm === "menu:perencanaan:rka-skpd" ||
        m.perm === "menu:perencanaan:dpa-skpd") &&
        (can("rka:read") || can("apbd:manage") || can("dashboard:view") || can("dpa:manage")))
  );

  const penatausahaanMenus = [
    {
      label: "Besaran UP",
      href: "/penatausahaan/pengaturan",
      icon: Coins,
      perm: "menu:penatausahaan:pengaturan",
    },
  ].filter(
    (m) =>
      can(m.perm) ||
      (m.perm === "menu:penatausahaan:pengaturan" &&
        (can("penatausahaan:up:read") ||
          can("penatausahaan:up:manage") ||
          isSuperadmin))
  );

  const canAccessSp3b =
    can("menu:penatausahaan:sp3b") ||
    can("sp3b:read") ||
    can("sp3b:write") ||
    isSuperadmin;

  // Modul Pengajuan: Khusus peran Superadmin (kode 0), PPTK (kode 9), dan PA/KPA (kode 7)
  const isPengajuanRoleAuthorized =
    session.roleKode === "0" ||
    session.roleKode === "SUPERADMIN" ||
    session.roleKode === "7" ||
    session.roleKode === "PA/KPA" ||
    session.roleKode === "9" ||
    session.roleKode === "PPTK" ||
    session.roleNama?.toLowerCase().includes("pptk") ||
    session.roleNama?.toLowerCase().includes("pa") ||
    session.roleNama?.toLowerCase().includes("kpa") ||
    isSuperadmin;

  const pengajuanSubMenus = [
    {
      label: "Nota Pemesanan",
      href: "/penatausahaan/pengajuan/nota-pemesanan",
      perm: "menu:penatausahaan:pengajuan-nota-pemesanan",
    },
    {
      label: "Pengadaan",
      href: "/penatausahaan/pengajuan/pengadaan",
      perm: "menu:penatausahaan:pengajuan-pengadaan",
    },
    {
      label: "Kuitansi",
      href: "/penatausahaan/pengajuan/kuitansi",
      perm: "menu:penatausahaan:pengajuan-kuitansi",
    },
    {
      label: "Upload Transfer",
      href: "/penatausahaan/pengajuan/upload-transfer",
      perm: "menu:penatausahaan:pengajuan-upload-transfer",
    },
    {
      label: "Register Kuitansi",
      href: "/penatausahaan/pengajuan/register-kuitansi",
      perm: "menu:penatausahaan:pengajuan-register",
    },
    {
      label: "Data Penerima",
      href: "/penatausahaan/pengajuan/penerima",
      perm: "menu:penatausahaan:pengajuan-penerima",
    },
  ].filter((m) =>
    m.perm === "menu:penatausahaan:pengajuan-penerima"
      ? can(m.perm)
      : isPengajuanRoleAuthorized ||
      can(m.perm) ||
      can("kuitansi:read") ||
      can("kuitansi:write")
  );

  const sppSubMenus = [
    {
      label: "SPP-UP",
      href: "/penatausahaan/spp/up",
      perm: "menu:penatausahaan:spp-up",
    },
    {
      label: "SPP-GU",
      href: "/penatausahaan/spp/gu",
      perm: "menu:penatausahaan:spp-gu",
    },
    {
      label: "SPP-GU Nihil",
      href: "/penatausahaan/spp/gu-nihil",
      perm: "menu:penatausahaan:spp-gu-nihil",
    },
    {
      label: "SPP-TU",
      href: "/penatausahaan/spp/tu",
      perm: "menu:penatausahaan:spp-tu",
    },
    {
      label: "SPP-TU Nihil",
      href: "/penatausahaan/spp/tu-nihil",
      perm: "menu:penatausahaan:spp-tu-nihil",
    },
    {
      label: "SPP-LS Gaji",
      href: "/penatausahaan/spp/ls-gaji",
      perm: "menu:penatausahaan:spp-ls-gaji",
    },
    {
      label: "SPP-LS Barang dan Jasa",
      href: "/penatausahaan/spp/ls-barang-jasa",
      perm: "menu:penatausahaan:spp-ls-barang-jasa",
    },
    {
      label: "SPP-GU KKPD",
      href: "/penatausahaan/spp/gu-kkpd",
      perm: "menu:penatausahaan:spp-gu-kkpd",
    },
    {
      label: "Register SPP",
      href: "/penatausahaan/spp/register",
      perm: "menu:penatausahaan:spp-register",
    },
  ].filter(
    (m) =>
      can(m.perm) ||
      can("spp:read") ||
      can("spp:write") ||
      isSuperadmin
  );

  const isSpmTahapDefaultRole =
    session.roleKode === "0" ||
    session.roleKode === "1" ||
    session.roleKode === "3" ||
    session.roleKode === "SUPERADMIN" ||
    isSuperadmin;

  const spmSubMenus = [
    {
      label: "Pembuatan SPM",
      href: "/penatausahaan/spm/pembuatan",
      perm: "menu:penatausahaan:spm",
      readPerm: "spm:read",
    },
    {
      label: "Pemeriksaan SPM",
      href: "/penatausahaan/spm/pemeriksaan",
      perm: "menu:penatausahaan:spm-pemeriksaan",
      readPerm: "spm:pemeriksaan:read",
      tahapOnly: true,
    },
    {
      label: "Verifikasi SPM",
      href: "/penatausahaan/spm/verifikasi",
      perm: "menu:penatausahaan:spm-verifikasi",
      readPerm: "spm:verifikasi:read",
      tahapOnly: true,
    },
    {
      label: "Persetujuan SPM",
      href: "/penatausahaan/spm/persetujuan",
      perm: "menu:penatausahaan:spm-persetujuan",
      readPerm: "spm:persetujuan:read",
      tahapOnly: true,
    },
    {
      label: "Register SPM",
      href: "/penatausahaan/spm/register",
      perm: "menu:penatausahaan:spm-register",
      readPerm: "spm:register:print",
    },
  ].filter((m) => {
    if ((m as any).tahapOnly) {
      return (
        can(m.perm) ||
        can(m.readPerm) ||
        isSpmTahapDefaultRole
      );
    }
    return (
      can(m.perm) ||
      can("spm:read") ||
      can("spm:write") ||
      can("menu:penatausahaan:spm-up") ||
      can("menu:penatausahaan:spm-gu") ||
      can("menu:penatausahaan:spm-tu") ||
      can("menu:penatausahaan:spm-ls-gaji") ||
      can("menu:penatausahaan:spm-ls-barjas") ||
      can("menu:penatausahaan:spm-up-kkpd") ||
      can("menu:penatausahaan:spm-gu-kkpd") ||
      can("spp:read") ||
      can("spp:write") ||
      isSuperadmin
    );
  });

  // Modul SP2D: Khusus peran BUD (kode 1), Bidang Perbendaharaan (kode 3), dan Superadmin (kode 0)
  const isSp2dRoleAuthorized =
    session.roleKode === "0" ||
    session.roleKode === "1" ||
    session.roleKode === "3" ||
    session.roleKode === "SUPERADMIN" ||
    isSuperadmin;

  const sp2dSubMenus = [
    {
      label: "Pembuatan SP2D",
      href: "/penatausahaan/sp2d/pembuatan",
      perm: "menu:penatausahaan:sp2d-pembuatan",
    },
    {
      label: "Verifikasi SP2D",
      href: "/penatausahaan/sp2d/verifikasi",
      perm: "menu:penatausahaan:sp2d-verifikasi",
    },
    {
      label: "Register SP2D",
      href: "/penatausahaan/sp2d/register",
      perm: "menu:penatausahaan:sp2d-register",
    },
    {
      label: "Monitoring Pencairan",
      href: "/penatausahaan/sp2d/monitoring",
      perm: "menu:penatausahaan:sp2d-monitoring",
    },
  ].filter(
    (m) =>
      isSp2dRoleAuthorized ||
      can(m.perm) ||
      can("sp2d:read") ||
      can("sp2d:write")
  );

  // Modul BUD: Khusus peran BUD (kode 1), Bidang Perbendaharaan (kode 3), dan Superadmin (kode 0)
  const isBudRoleAuthorized =
    session.roleKode === "0" ||
    session.roleKode === "1" ||
    session.roleKode === "3" ||
    session.roleKode === "SUPERADMIN" ||
    isSuperadmin;

  const spbSubMenus = [
    {
      label: "Pembuatan SPB",
      href: "/penatausahaan/spb/pembuatan",
      perm: "menu:penatausahaan:spb-pembuatan",
    },
    {
      label: "Register SPB",
      href: "/penatausahaan/spb/register",
      perm: "menu:penatausahaan:spb-register",
    },
  ].filter(
    (m) =>
      can(m.perm) ||
      can("spb:read") ||
      can("spb:write") ||
      can("spb:verify") ||
      isSuperadmin
  );

  const budSubMenus = [
    {
      label: "Penerimaan Daerah",
      href: "/penatausahaan/bud/penerimaan",
      perm: "menu:penatausahaan:bud-penerimaan",
    },
    {
      label: "Pengeluaran Daerah",
      href: "/penatausahaan/bud/pengeluaran",
      perm: "menu:penatausahaan:bud-pengeluaran",
    },
    {
      label: "Buku Kas Umum Daerah",
      href: "/penatausahaan/bud/bku",
      perm: "menu:penatausahaan:bud-bku",
    },
    {
      label: "Saldo Kasda",
      href: "/penatausahaan/bud/saldo-kasda",
      perm: "menu:penatausahaan:bud-saldo-kasda",
    },
    {
      label: "DTH dan RTH",
      href: "/penatausahaan/bud/dth-rth",
      perm: "menu:penatausahaan:bud-dth-rth",
    },
    {
      label: "Rekapitulasi Penerimaan",
      href: "/penatausahaan/bud/rekap-penerimaan",
      perm: "menu:penatausahaan:bud-rekap-penerimaan",
    },
    {
      label: "Rekapitulasi Pengeluaran",
      href: "/penatausahaan/bud/rekap-pengeluaran",
      perm: "menu:penatausahaan:bud-rekap-pengeluaran",
    },
  ].filter(
    (m) =>
      isBudRoleAuthorized ||
      can(m.perm) ||
      can("bud:read") ||
      can("bud:write")
  );

  const isBendaharaPenerimaanAuthorized =
    session.roleKode === "0" ||
    session.roleKode === "1" ||
    session.roleKode === "2" ||
    session.roleKode === "SUPERADMIN" ||
    (session.roleNama || "").toUpperCase().includes("PENERIMAAN") ||
    (session.roleNama || "").toUpperCase().includes("OPD") ||
    isSuperadmin;

  const bendaharaPenerimaanSubMenus = [
    {
      label: "Penetapan",
      href: "/penatausahaan/bendahara-penerimaan/penetapan",
      perm: "menu:penatausahaan:bendahara-penerimaan-penetapan",
    },
    {
      label: "Penerimaan",
      href: "/penatausahaan/bendahara-penerimaan/penerimaan",
      perm: "menu:penatausahaan:bendahara-penerimaan-penerimaan",
    },
  ].filter(
    (m) =>
      isBendaharaPenerimaanAuthorized ||
      can(m.perm) ||
      can("bendahara-penerimaan:read") ||
      can("bendahara-penerimaan:write")
  );

  const postingJurnalSubMenus = [
    {
      label: "Jurnal Penetapan",
      href: "/akuntansi/posting-jurnal/penetapan",
      perm: "menu:akuntansi:jurnal-penetapan",
    },
    {
      label: "Jurnal Penerimaan",
      href: "/akuntansi/posting-jurnal/penerimaan",
      perm: "menu:akuntansi:jurnal-penerimaan",
    },
    {
      label: "Jurnal SP2D",
      href: "/akuntansi/posting-jurnal/sp2d",
      perm: "menu:akuntansi:jurnal-sp2d",
    },
    {
      label: "Jurnal SPB",
      href: "/akuntansi/posting-jurnal/spb",
      perm: "menu:akuntansi:jurnal-spb",
    },
    {
      label: "Jurnal SPJ UP/GU/TU",
      href: "/akuntansi/posting-jurnal/spj",
      perm: "menu:akuntansi:jurnal-spj",
    },
    {
      label: "Jurnal Sisa Kas/Pengembalian",
      href: "/akuntansi/posting-jurnal/setor-sisa-kas",
      perm: "menu:akuntansi:jurnal-setor-sisa",
    },
    {
      label: "Jurnal Penerimaan Persediaan",
      href: "/akuntansi/posting-jurnal/penerimaan-barang",
      perm: "menu:akuntansi:jurnal-penerimaan-barang",
    },
    {
      label: "Jurnal Penerimaan Aset Tetap",
      href: "/akuntansi/posting-jurnal/penerimaan-aset",
      perm: "menu:akuntansi:jurnal-penerimaan-aset",
    },
  ].filter(
    (m) =>
      can(m.perm) || can("akuntansi:read") || can("akuntansi:post")
  );

  const laporanKeuanganSubMenus = [
    {
      label: "LRA",
      href: "/akuntansi/laporan-keuangan/lra",
      perm: "menu:akuntansi:laporan-lra",
    },
    {
      label: "LO",
      href: "/akuntansi/laporan-keuangan/lo",
      perm: "menu:akuntansi:laporan-lo",
    },
    {
      label: "Neraca",
      href: "/akuntansi/laporan-keuangan/neraca",
      perm: "menu:akuntansi:laporan-neraca",
    },
    {
      label: "LAK",
      href: "/akuntansi/laporan-keuangan/lak",
      perm: "menu:akuntansi:laporan-lak",
    },
    {
      label: "LPE",
      href: "/akuntansi/laporan-keuangan/lpe",
      perm: "menu:akuntansi:laporan-lpe",
    },
    {
      label: "LPSAL",
      href: "/akuntansi/laporan-keuangan/lpsal",
      perm: "menu:akuntansi:laporan-lpsal",
    },
  ].filter(
    (m) =>
      can(m.perm) || can("akuntansi:read") || can("akuntansi:post")
  );

  const laporanKeuanganSkpdSubMenus = [
    {
      label: "LRA",
      href: "/akuntansi/laporan-keuangan-skpd/lra",
      perm: "menu:akuntansi:laporan-lra-skpd",
    },
    {
      label: "LO",
      href: "/akuntansi/laporan-keuangan-skpd/lo",
      perm: "menu:akuntansi:laporan-lo-skpd",
    },
    {
      label: "Neraca",
      href: "/akuntansi/laporan-keuangan-skpd/neraca",
      perm: "menu:akuntansi:laporan-neraca-skpd",
    },
    {
      label: "LPE",
      href: "/akuntansi/laporan-keuangan-skpd/lpe",
      perm: "menu:akuntansi:laporan-lpe-skpd",
    },
  ].filter(
    (m) =>
      can(m.perm) || can("akuntansi:read") || can("akuntansi:post")
  );

  // Modul Bendahara Pengeluaran: Khusus peran BUD (kode 1), Bendahara Pengeluaran (kode 10), dan Superadmin (kode 0)
  const isBendaharaRoleAuthorized =
    session.roleKode === "0" ||
    session.roleKode === "1" ||
    session.roleKode === "10" ||
    session.roleKode === "SUPERADMIN" ||
    isSuperadmin;

  const bendaharaSubMenus = [
    {
      label: "Pembukuan SP2D",
      href: "/penatausahaan/bendahara-pengeluaran/pembukuan-sp2d",
      perm: "menu:penatausahaan:bendahara-pembukuan-sp2d",
    },
    {
      label: "Validasi SPJ",
      href: "/penatausahaan/bendahara-pengeluaran/validasi-spj",
      perm: "menu:penatausahaan:bendahara-validasi-spj",
    },
    {
      label: "Validasi Transfer Multi",
      href: "/penatausahaan/bendahara-pengeluaran/validasi-transfer-multi",
      perm: "menu:penatausahaan:bendahara-validasi-transfer-multi",
    },
    {
      label: "Pembukuan SPJ",
      href: "/penatausahaan/bendahara-pengeluaran/pembukuan-spj",
      perm: "menu:penatausahaan:bendahara-pembukuan-spj",
    },
    {
      label: "Penerimaan Potongan",
      href: "/penatausahaan/bendahara-pengeluaran/penerimaan-potongan",
      perm: "menu:penatausahaan:bendahara-penerimaan-potongan",
    },
    {
      label: "Penyetoran Potongan",
      href: "/penatausahaan/bendahara-pengeluaran/penyetoran-potongan",
      perm: "menu:penatausahaan:bendahara-penyetoran-potongan",
    },
    {
      label: "Penerbitan STS",
      href: "/penatausahaan/bendahara-pengeluaran/penerbitan-sts",
      perm: "menu:penatausahaan:bendahara-penerbitan-sts",
    },
    {
      label: "Setor Sisa Kas (UP/GU/TU)",
      href: "/penatausahaan/bendahara-pengeluaran/setor-sisa-kas",
      perm: "menu:penatausahaan:bendahara-setor-sisa-kas",
    },
    {
      label: "Pengembalian",
      href: "/penatausahaan/bendahara-pengeluaran/pengembalian",
      perm: "menu:penatausahaan:bendahara-pengembalian",
    },
    {
      label: "Rekal Transaksi",
      href: "/penatausahaan/bendahara-pengeluaran/rekal-transaksi",
      perm: "menu:penatausahaan:bendahara-rekal-transaksi",
    },
    {
      label: "LPJ",
      href: "/penatausahaan/bendahara-pengeluaran/lpj",
      perm: "menu:penatausahaan:bendahara-lpj",
    },
    {
      label: "LPJ-KKPD",
      href: "/penatausahaan/bendahara-pengeluaran/lpj-kkpd",
      perm: "menu:penatausahaan:bendahara-lpj-kkpd",
    },
  ].filter(
    (m) =>
      isBendaharaRoleAuthorized ||
      can(m.perm) ||
      can("bendahara:read") ||
      can("bendahara:write")
  );

  // Auto-expand menu penatausahaan untuk role penatausahaan (Kasubag Keuangan, Perbendaharaan, BUD, Bendahara Pengeluaran, PPTK, PA/KPA)
  useEffect(() => {
    if (
      perencanaanMenus.length === 0 &&
      (pengajuanSubMenus.length > 0 ||
        spmSubMenus.length > 0 ||
        sp2dSubMenus.length > 0 ||
        budSubMenus.length > 0 ||
        bendaharaSubMenus.length > 0)
    ) {
      setOpenGroups((prev) => ({ ...prev, penatausahaan: true }));
      if (pengajuanSubMenus.length > 0) setPengajuanDropdownOpen(true);
      if (spmSubMenus.length > 0) setSpmDropdownOpen(true);
      if (sp2dSubMenus.length > 0) setSp2dDropdownOpen(true);
      if (budSubMenus.length > 0) setBudDropdownOpen(true);
      if (bendaharaSubMenus.length > 0) setBendaharaDropdownOpen(true);
    }
  }, [
    perencanaanMenus.length,
    spmSubMenus.length,
    sp2dSubMenus.length,
    budSubMenus.length,
    bendaharaSubMenus.length,
  ]);

  const pengaturanMenus = [
    {
      label: "Data Pegawai / User",
      href: "/admin/users",
      icon: Users,
      perm: "menu:admin:users",
    },
    {
      label: "Role & Hak Akses",
      href: "/admin/roles",
      icon: Shield,
      perm: "menu:admin:roles",
    },
    {
      label: "Laporan Audit Log",
      href: "/admin/audit-log",
      icon: History,
      perm: "menu:admin:audit",
    },
    {
      label: "Setting Koneksi",
      href: "/admin/koneksi",
      icon: Database,
      perm: "menu:admin:koneksi",
    },
  ].filter((m) => can(m.perm));

  const masterOrganisasiMenus = [
    {
      label: "Master Rekening",
      href: "/master/rekening",
      icon: BookOpen,
      perm: "menu:master:rekening",
    },
    {
      label: "Master OPD",
      href: "/master/opd",
      icon: Building2,
      perm: "menu:master:opd",
    },
    {
      label: "Master Unit",
      href: "/master/unit",
      icon: GitBranch,
      perm: "menu:master:unit",
    },
    {
      label: "Master Bank",
      href: "/master/bank",
      icon: Landmark,
      perm: "menu:master:bank",
    },
  ].filter((m) => can(m.perm));

  const masterNomenklaturMenus = [
    {
      label: "Master Program",
      href: "/master/program",
      icon: Layers,
      perm: "menu:master:program",
    },
    {
      label: "Master Kegiatan",
      href: "/master/kegiatan",
      icon: FolderKanban,
      perm: "menu:master:kegiatan",
    },
    {
      label: "Master Sub Kegiatan",
      href: "/master/subkegiatan",
      icon: ListChecks,
      perm: "menu:master:subkegiatan",
    },
    {
      label: "Master Sumber Dana",
      href: "/master/sumber-dana",
      icon: Wallet,
      perm: "menu:master:sumber-dana",
    },
  ].filter((m) => can(m.perm));

  const masterReferensiMenus = [
    {
      label: "Tahun Anggaran",
      href: "/master/tahun-anggaran",
      icon: Calendar,
      perm: "menu:master:tahun-anggaran",
    },
    {
      label: "Standar Harga (SSH)",
      href: "/master/standar-harga",
      icon: Tags,
      perm: "menu:master:standar-harga",
    },
    {
      label: "Import Template",
      href: "/master/import",
      icon: UploadCloud,
      perm: "menu:master:import",
    },
  ].filter((m) => can(m.perm));

  const hasAnyMasterSection =
    masterOrganisasiMenus.length > 0 ||
    masterNomenklaturMenus.length > 0 ||
    masterReferensiMenus.length > 0;

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  // Modal Ganti Password Mandiri
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);

  function openChangePasswordModal() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowCurrentPwd(false);
    setShowNewPwd(false);
    setShowConfirmPwd(false);
    setPwdError(null);
    setPwdSuccess(null);
    setPwdModalOpen(true);
  }

  async function handleSubmitChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(null);

    if (newPassword.length < 6) {
      setPwdError("Password baru minimal 6 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("Konfirmasi password baru tidak cocok.");
      return;
    }

    setPwdLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Gagal memperbarui password.");
      }
      setPwdSuccess(json.message || "Password berhasil diperbarui.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPwdError(err?.message || "Gagal memperbarui password.");
    } finally {
      setPwdLoading(false);
    }
  }

  const currentPageTitle =
    PAGE_TITLES[pathname] || "SITARIDA — PENGELOLAAN KEUANGAN DAERAH";

  if (!mounted) {
    return <div className="min-h-screen bg-[#D6DADE]" />;
  }

  return (
    <div className="min-h-screen flex bg-[#D6DADE] text-gray-800">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR KIRI — GAYA CAKRA MERAH TUA (#5E0E14) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 bg-[#5E0E14] text-white flex flex-col transition-all duration-200 lg:static ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          } ${desktopCollapsed ? "lg:w-0 lg:overflow-hidden" : "w-64"}`}
      >
        {/* Logo & Brand Header */}
        <div className="h-14 px-4 bg-[#4A0A0F] border-b border-red-900/60 flex items-center gap-3 shrink-0">
          <img
            src="/Logo-Tapsel.png"
            alt="Logo Tapanuli Selatan"
            className="w-8 h-8 object-contain drop-shadow shrink-0"
          />
          <span className="text-xl font-black tracking-wide text-white">
            SITARIDA
          </span>
        </div>

        {/* Isi Menu Sidebar (Dinamis sesuai Pemetaan Role & Hak Akses) */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {can("dashboard:view") && (
            <Link
              href="/dashboard"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all shadow-sm ${pathname === "/dashboard"
                ? "bg-white text-[#88131A] font-bold"
                : "bg-[#7A151D] hover:bg-[#991B1B] text-white"
                }`}
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" />
              <span>Dashboard (TA {activeTahun.tahun})</span>
            </Link>
          )}

          {/* MENU UTAMA: MODUL PERENCANAAN */}
          {perencanaanMenus.length > 0 && (
            <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/20">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => toggleGroup("perencanaan")}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-300" />
                  <span className="tracking-wide">Perencanaan</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${openGroups.perencanaan ? "rotate-180" : ""
                    }`}
                />
              </button>

              {openGroups.perencanaan && (
                <div className="space-y-1.5 pt-0.5">
                  {perencanaanMenus.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${active
                          ? "bg-white text-[#88131A] font-bold shadow-sm"
                          : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                          }`}
                      >
                        <SubIcon
                          className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[#88131A]" : "text-amber-200"
                            }`}
                        />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MENU UTAMA: PENATAUSAHAAN */}
          {(penatausahaanMenus.length > 0 ||
            pengajuanSubMenus.length > 0 ||
            sppSubMenus.length > 0 ||
            spmSubMenus.length > 0 ||
            canAccessSp3b ||
            sp2dSubMenus.length > 0 ||
            spbSubMenus.length > 0 ||
            budSubMenus.length > 0 ||
            bendaharaSubMenus.length > 0) && (
              <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/15">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => toggleGroup("penatausahaan")}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Coins className="w-4 h-4 text-amber-300" />
                    <span>Penatausahaan</span>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${openGroups.penatausahaan ? "rotate-180" : ""
                      }`}
                  />
                </button>

                {openGroups.penatausahaan && (
                  <div className="space-y-1.5 pt-0.5">
                    {penatausahaanMenus.map((sub) => {
                      const SubIcon = sub.icon;
                      const active = pathname === sub.href;
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setSidebarOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${active
                            ? "bg-white text-[#88131A] font-bold shadow-sm"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <SubIcon
                            className={`w-3.5 h-3.5 shrink-0 ${active ? "text-[#88131A]" : "text-amber-200"
                              }`}
                          />
                          <span className="truncate">{sub.label}</span>
                        </Link>
                      );
                    })}

                    {/* SUB-MENU DROPDOWN PENGAJUAN */}
                    {pengajuanSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setPengajuanDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/pengajuan")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Receipt className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>Pengajuan</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${pengajuanDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {pengajuanDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {pengajuanSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU DROPDOWN SPP */}
                    {sppSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSppDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/spp")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <FileText className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>SPP</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${sppDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {sppDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {sppSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU DROPDOWN SPM */}
                    {spmSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSpmDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/spm")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <FileCheck2 className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>SPM</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${spmDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {spmDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {spmSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU SP3B (DI BAWAH MENU SPM) */}
                    {canAccessSp3b && (
                      <Link
                        href="/penatausahaan/sp3b"
                        onClick={() => setSidebarOpen(false)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${pathname.startsWith("/penatausahaan/sp3b")
                          ? "bg-white text-[#88131A] font-bold shadow-sm"
                          : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                          }`}
                      >
                        <FileSpreadsheet
                          className={`w-3.5 h-3.5 shrink-0 ${pathname.startsWith("/penatausahaan/sp3b")
                            ? "text-[#88131A]"
                            : "text-amber-200"
                            }`}
                        />
                        <span>SP3B</span>
                      </Link>
                    )}

                    {/* SUB-MENU DROPDOWN SP2D (KHUSUS BUD & PERBENDAHARAAN) */}
                    {sp2dSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSp2dDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/sp2d")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Landmark className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>SP2D</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${sp2dDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {sp2dDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {sp2dSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU DROPDOWN SPB (SURAT PENGESAHAN BELANJA) */}
                    {spbSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setSpbDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/spb")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <FileCheck2 className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>SPB</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${spbDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {spbDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {spbSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU DROPDOWN BENDAHARA UMUM DAERAH (BUD) */}
                    {budSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setBudDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/bud")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Building2 className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>Bendahara Umum Daerah</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${budDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {budDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {budSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU DROPDOWN BENDAHARA PENERIMAAN */}
                    {bendaharaPenerimaanSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setBendaharaPenerimaanDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/bendahara-penerimaan")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <WalletCards className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>Bendahara Penerimaan</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${bendaharaPenerimaanDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {bendaharaPenerimaanDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {bendaharaPenerimaanSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* SUB-MENU DROPDOWN BENDAHARA PENGELUARAN */}
                    {bendaharaSubMenus.length > 0 && (
                      <div className="space-y-1 pt-0.5">
                        <button
                          type="button"
                          onClick={() => setBendaharaDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/penatausahaan/bendahara-pengeluaran")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <WalletCards className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>Bendahara Pengeluaran</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${bendaharaDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {bendaharaDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {bendaharaSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

          {/* GRUP MENU AKUNTANSI / PELAPORAN */}
          {(postingJurnalSubMenus.length > 0 ||
            laporanKeuanganSubMenus.length > 0 ||
            laporanKeuanganSkpdSubMenus.length > 0 ||
            can("menu:akuntansi:jurnal-penyesuaian") ||
            can("akuntansi:read") ||
            can("akuntansi:post")) && (
              <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/15">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => toggleGroup("akuntansi")}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>Akuntansi / Pelaporan</span>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${openGroups.akuntansi ? "rotate-180" : ""
                      }`}
                  />
                </button>

                {openGroups.akuntansi && (
                  <div className="space-y-1 pt-0.5">
                    {postingJurnalSubMenus.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPostingJurnalDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/akuntansi/posting-jurnal")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Layers className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>Posting Jurnal</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${postingJurnalDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {postingJurnalDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {postingJurnalSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {(can("menu:akuntansi:jurnal-penyesuaian") ||
                      can("akuntansi:read") ||
                      can("akuntansi:post")) && (
                        <Link
                          href="/akuntansi/jurnal-penyesuaian"
                          onClick={() => setSidebarOpen(false)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${pathname === "/akuntansi/jurnal-penyesuaian"
                            ? "bg-white text-[#88131A] font-bold shadow-sm"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${pathname === "/akuntansi/jurnal-penyesuaian"
                              ? "text-[#88131A]"
                              : "text-amber-200"
                              }`}
                          />
                          <span className="truncate">Jurnal Penyesuaian</span>
                        </Link>
                      )}

                    {(can("menu:akuntansi:buku-besar") ||
                      can("akuntansi:read") ||
                      can("akuntansi:post")) && (
                        <Link
                          href="/akuntansi/buku-besar"
                          onClick={() => setSidebarOpen(false)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${pathname === "/akuntansi/buku-besar"
                            ? "bg-white text-[#88131A] font-bold shadow-sm"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${pathname === "/akuntansi/buku-besar"
                              ? "text-[#88131A]"
                              : "text-amber-200"
                              }`}
                          />
                          <span className="truncate">Buku Besar</span>
                        </Link>
                      )}

                    {(can("menu:akuntansi:saldo-awal") ||
                      can("akuntansi:read") ||
                      can("akuntansi:post")) && (
                        <Link
                          href="/akuntansi/saldo-awal"
                          onClick={() => setSidebarOpen(false)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${pathname === "/akuntansi/saldo-awal"
                            ? "bg-white text-[#88131A] font-bold shadow-sm"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${pathname === "/akuntansi/saldo-awal"
                              ? "text-[#88131A]"
                              : "text-amber-200"
                              }`}
                          />
                          <span className="truncate">Input Saldo Awal</span>
                        </Link>
                      )}

                    {(can("menu:akuntansi:neraca-saldo") ||
                      can("akuntansi:read") ||
                      can("akuntansi:post")) && (
                        <Link
                          href="/akuntansi/neraca-saldo"
                          onClick={() => setSidebarOpen(false)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${pathname === "/akuntansi/neraca-saldo"
                            ? "bg-white text-[#88131A] font-bold shadow-sm"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <FileText
                            className={`w-3.5 h-3.5 shrink-0 ${pathname === "/akuntansi/neraca-saldo"
                              ? "text-[#88131A]"
                              : "text-amber-200"
                              }`}
                          />
                          <span className="truncate">Neraca Saldo</span>
                        </Link>
                      )}

                    {laporanKeuanganSkpdSubMenus.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setLaporanKeuanganSkpdDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/akuntansi/laporan-keuangan-skpd")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Layers className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>LK SKPD</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${laporanKeuanganSkpdDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {laporanKeuanganSkpdDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {laporanKeuanganSkpdSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}

                    {laporanKeuanganSubMenus.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setLaporanKeuanganDropdownOpen((prev) => !prev)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all cursor-pointer ${pathname.startsWith("/akuntansi/laporan-keuangan/")
                            ? "bg-[#7A121A] text-white font-bold"
                            : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <Layers className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                            <span>LK SKPKD</span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 transition-transform ${laporanKeuanganDropdownOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {laporanKeuanganDropdownOpen && (
                          <div className="pl-3.5 space-y-1 border-l-2 border-red-300/20 ml-2 py-0.5">
                            {laporanKeuanganSubMenus.map((sub) => {
                              const active = pathname === sub.href;
                              return (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  onClick={() => setSidebarOpen(false)}
                                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all ${active
                                    ? "bg-white text-[#88131A] font-bold shadow-sm"
                                    : "text-red-100 hover:text-white hover:bg-[#7A121A] font-medium"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${active ? "bg-[#88131A]" : "bg-red-300/60"
                                      }`}
                                  />
                                  <span className="truncate">{sub.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        )}
                      </>
                    )}


                  </div>
                )}
              </div>
            )}

          {hasAnyMasterSection && (
            <div className="pt-2 px-1">
              <div className="text-[11px] text-red-200/90 font-medium">
                Master Data
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-white mt-1.5 px-1">
                <div className="flex items-center gap-2">
                  <Grid className="w-3.5 h-3.5 text-red-200" />
                  <span>Kelola Master Data</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-red-200" />
              </div>
            </div>
          )}

          {/* KARTU GRUP 1: Rekening, OPD & Unit */}
          {masterOrganisasiMenus.length > 0 && (
            <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/15">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => toggleGroup("masterRekeningOpd")}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-red-100" />
                  <span>Rekening & Organisasi</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${openGroups.masterRekeningOpd ? "rotate-180" : ""
                    }`}
                />
              </button>

              {openGroups.masterRekeningOpd && (
                <div className="space-y-1.5 pt-0.5">
                  {masterOrganisasiMenus.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${active
                          ? "bg-white text-[#88131A] font-bold shadow-sm"
                          : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                          }`}
                      >
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* KARTU GRUP 2: Program, Kegiatan, Sub Kegiatan, Sumber Dana */}
          {masterNomenklaturMenus.length > 0 && (
            <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/15">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => toggleGroup("masterNomenklatur")}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-red-100" />
                  <span>Nomenklatur & Dana</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${openGroups.masterNomenklatur ? "rotate-180" : ""
                    }`}
                />
              </button>

              {openGroups.masterNomenklatur && (
                <div className="space-y-1.5 pt-0.5">
                  {masterNomenklaturMenus.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${active
                          ? "bg-white text-[#88131A] font-bold shadow-sm"
                          : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                          }`}
                      >
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* KARTU GRUP 3: Tahun Anggaran, Standar Harga & Import */}
          {masterReferensiMenus.length > 0 && (
            <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/15">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => toggleGroup("masterReferensi")}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-red-100" />
                  <span>Pengaturan Master</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${openGroups.masterReferensi ? "rotate-180" : ""
                    }`}
                />
              </button>

              {openGroups.masterReferensi && (
                <div className="space-y-1.5 pt-0.5">
                  {masterReferensiMenus.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${active
                          ? "bg-white text-[#88131A] font-bold shadow-sm"
                          : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                          }`}
                      >
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MENU UTAMA: PENGATURAN */}
          {pengaturanMenus.length > 0 && (
            <div className="bg-[#8E1B24] rounded-xl p-2 space-y-1.5 shadow-sm border border-red-400/15">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => toggleGroup("pengaturan")}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-red-100" />
                  <span>Pengaturan Hak Aksess</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${openGroups.pengaturan ? "rotate-180" : ""
                    }`}
                />
              </button>

              {openGroups.pengaturan && (
                <div className="space-y-1.5 pt-0.5">
                  {pengaturanMenus.map((sub) => {
                    const SubIcon = sub.icon;
                    const active = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs transition-all ${active
                          ? "bg-white text-[#88131A] font-bold shadow-sm"
                          : "bg-[#5E0E14] hover:bg-[#46090E] text-white font-medium"
                          }`}
                      >
                        <SubIcon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>



        {/* Tombol Ganti Password & Keluar */}
        <div className="p-3 border-t border-red-900/50 space-y-2">
          <button
            type="button"
            suppressHydrationWarning
            onClick={openChangePasswordModal}
            className="w-full flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#6B1016] hover:bg-[#5E0E14] border border-red-300/20 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <KeyRound className="w-4 h-4 text-amber-300" />
            <span>Ganti Password</span>
          </button>
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#A8242C] hover:bg-[#DC2626] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* AREA KONTEN UTAMA */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* TOP HEADER BAR — MERAH (#991B1B) PERSIS GAYA CAKRA */}
        <header className="h-14 bg-[#991B1B] text-white px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden w-7 h-7 rounded-full bg-white/90 text-[#88131A] flex items-center justify-center shadow-sm"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setDesktopCollapsed(!desktopCollapsed)}
              className="hidden lg:flex w-7 h-7 rounded-full bg-white/90 hover:bg-white text-[#88131A] items-center justify-center shadow-sm transition-transform"
              title="Sembunyikan/Tampilkan Sidebar"
            >
              {desktopCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>

            {/* Badge Tahun Anggaran Sesi Login (Otomatis dari pilihan Login) */}
            <div className="bg-[#6B1016] border border-red-300/30 rounded-md px-4 py-1.5 flex items-center gap-2 shadow-inner">
              <span className="text-xs font-extrabold tracking-wider text-white uppercase">
                TAHUN {activeTahun.tahun}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-900/80 text-red-100 font-bold">
                {activeTahun.tahapAktif}
              </span>
            </div>
          </div>

          {/* Kanan Header */}
          <div className="flex items-center gap-4">

            <div className="text-right leading-tight">
              <div className="text-xs sm:text-sm font-extrabold text-white flex items-center justify-end gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-red-950/70 border border-red-300/30 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                  {session.unitKerjaId
                    ? "LEVEL UNIT"
                    : session.isCrossOpd || session.roleKode === "SUPERADMIN" || session.roleKode === "0"
                      ? "LINTAS OPD"
                      : "LEVEL OPD"}
                </span>
                <span>
                  {session.unitKerjaNama ||
                    session.opdNama ||
                    "BPKPAD Kab. Tapanuli Selatan"}
                </span>
              </div>
              <div className="text-[11px] text-red-100 font-medium">
                {session.namaLengkap} ({session.roleNama})
              </div>
            </div>

            <button
              type="button"
              suppressHydrationWarning
              onClick={openChangePasswordModal}
              title="Ganti Password"
              className="w-9 h-9 rounded-full bg-white text-[#88131A] hover:bg-amber-50 flex items-center justify-center shadow-sm shrink-0 cursor-pointer transition"
            >
              <UserCircle2 className="w-7 h-7" />
            </button>
          </div>
        </header>

        {/* SUB-HEADER PUTIH */}
        <div className="bg-white border-b border-gray-200 px-5 py-2.5 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 text-[#5E0E14] font-extrabold text-sm tracking-wide">
            <Users className="w-4 h-4 text-[#991B1B]" />
            <span>{currentPageTitle}</span>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
            <span>Sesi Login Tahun Anggaran:</span>
            <span className="px-2 py-0.5 rounded bg-red-50 text-[#991B1B] border border-red-200 font-bold text-[11px]">
              TA {activeTahun.tahun} • {activeTahun.status}
            </span>
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        <main className="flex-1 p-4 lg:p-5 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* FOOTER PUTIH */}
        <footer className="bg-white border-t border-gray-200 px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-600">
          <div>© {activeTahun.tahun} BPKPAD Team Developer</div>
          <div className="font-bold text-gray-800">Version 1.03</div>
        </footer>
      </div>

      {/* MODAL GANTI PASSWORD MANDIRI */}
      {pwdModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#5E0E14] to-[#88131A] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="text-sm font-bold">Ganti Password</h3>
                  <p className="text-[11px] text-white/80">
                    {session.namaLengkap} ({session.username})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPwdModalOpen(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitChangePassword} className="p-5 space-y-4 text-xs">
              {pwdError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{pwdError}</span>
                </div>
              )}

              {pwdSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{pwdSuccess}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Password Lama <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPwd ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan password saat ini"
                    className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-xl focus:outline-none focus:border-[#5E0E14]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPwd((p) => !p)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Password Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPwd ? "text" : "password"}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-xl focus:outline-none focus:border-[#5E0E14]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPwd((p) => !p)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Konfirmasi Password Baru <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPwd ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi password baru"
                    className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-xl focus:outline-none focus:border-[#5E0E14]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPwd((p) => !p)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPwdModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={pwdLoading}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#88131A] text-white font-bold shadow-xs hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  {pwdLoading ? "Menyimpan..." : "Simpan Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
