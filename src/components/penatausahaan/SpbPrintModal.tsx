"use client";

import React, { useState, useEffect } from "react";
import { Printer, X } from "lucide-react";

interface PejabatBudItem {
  id: string;
  nama: string;
  nip?: string | null;
  jabatan?: string | null;
}

interface Sp3bDetailRow {
  kd_rek6: string;
  nm_rek6: string;
  nilai: number;
}

interface SpbPrintItem {
  id: string;
  tahunAnggaran: number;
  no_sp2b: string;
  tgl_sp2b: string;
  no_sp3b: string;
  tgl_sp3b?: string | null;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit?: string | null;
  nm_unit?: string | null;
  pendapatan: number;
  belanja: number;
  jenis: string;
  rincianBelanja?: Sp3bDetailRow[];
}

interface SpbPrintModalProps {
  open: boolean;
  item: SpbPrintItem | null;
  budList: PejabatBudItem[];
  onClose: () => void;
}

const BULAN_INDO = [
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

function formatTanggalPanjang(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const day = String(d.getDate()).padStart(2, "0");
  const month = BULAN_INDO[d.getMonth()] || "";
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function formatAngkaSpb(val: number): string {
  const rounded = Math.round(Number(val) || 0);
  const formatted = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(rounded);
  return `${formatted},-`;
}

export default function SpbPrintModal({
  open,
  item,
  budList,
  onClose,
}: SpbPrintModalProps) {
  const [selectedBudId, setSelectedBudId] = useState("");
  const [budNama, setBudNama] = useState("");
  const [budNip, setBudNip] = useState("");
  const [budJabatan, setBudJabatan] = useState("KUASA BENDAHARA UMUM DAERAH");

  useEffect(() => {
    if (open && budList.length > 0) {
      const first = budList[0];
      setSelectedBudId(first.id);
      setBudNama(first.nama || "");
      setBudNip(first.nip || "");
      setBudJabatan(
        (first.jabatan || "KUASA BENDAHARA UMUM DAERAH").toUpperCase()
      );
    }
  }, [open, budList]);

  if (!open || !item) return null;

  const belanjaList = item.rincianBelanja || [];
  const belanjaPegawai = belanjaList
    .filter((r) => (r.kd_rek6 || "").startsWith("5.1.01"))
    .reduce((s, r) => s + (Number(r.nilai) || 0), 0);
  const belanjaBarjas = belanjaList
    .filter((r) => (r.kd_rek6 || "").startsWith("5.1.02"))
    .reduce((s, r) => s + (Number(r.nilai) || 0), 0);
  const belanjaModal = belanjaList
    .filter((r) => (r.kd_rek6 || "").startsWith("5.2"))
    .reduce((s, r) => s + (Number(r.nilai) || 0), 0);

  const saldoAwal = Number(item.pendapatan) || 0;
  const totalBelanja = Number(item.belanja) || 0;
  const saldoAkhir = saldoAwal - totalBelanja;

  const orgLabel = item.kd_unit
    ? `${item.kd_unit} - ${item.nm_unit || item.nm_skpd}`
    : `${item.kd_skpd} - ${item.nm_skpd}`;

  function handlePrint() {
    if (!item) return;
    const win = window.open("", "_blank");
    if (!win) return;

    const esc = (s: string) =>
      (s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const logoUrl = `${window.location.origin}/Logo-Tapsel.png`;

    const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>SPB - ${esc(item.no_sp2b)}</title>
    <style>
      @page {
        size: A4 portrait;
        margin: 12mm;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        font-family: "Times New Roman", Times, serif;
        color: #000;
        font-size: 10pt;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .box {
        border: 1px solid #000;
        width: 100%;
      }
      .row-2col {
        display: table;
        width: 100%;
        table-layout: fixed;
        border-bottom: 1px solid #000;
      }
      .col-left, .col-right {
        display: table-cell;
        width: 50%;
        vertical-align: middle;
        padding: 10px 12px;
      }
      .col-left {
        border-right: 1px solid #000;
      }
      .header-left {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .header-left img {
        width: 52px;
        height: auto;
      }
      .header-title {
        flex: 1;
        text-align: center;
        font-weight: bold;
        font-size: 11pt;
        line-height: 1.3;
        text-transform: uppercase;
      }
      .header-right {
        text-align: center;
        font-weight: bold;
        font-size: 11pt;
        line-height: 1.35;
        text-transform: uppercase;
      }
      .meta-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 9pt;
      }
      .meta-table td {
        padding: 1.5px 2px;
        vertical-align: top;
      }
      .meta-label { width: 115px; }
      .meta-colon { width: 10px; text-align: center; }
      .body-section {
        padding: 18px 20px 26px 20px;
        border-bottom: 1px solid #000;
      }
      .angka-table {
        width: 100%;
        max-width: 540px;
        margin-left: 85px;
        border-collapse: collapse;
        font-size: 9.5pt;
      }
      .angka-table td {
        padding: 3px 4px;
      }
      .angka-rp {
        width: 35px;
        text-align: left;
      }
      .angka-val {
        width: 140px;
        text-align: right;
      }
      .footer-section {
        padding: 20px 36px 24px 20px;
        display: flex;
        justify-content: flex-end;
      }
      .ttd-box {
        width: 260px;
        text-align: center;
        font-size: 9.5pt;
      }
      .ttd-space {
        height: 56px;
      }
    </style>
  </head>
  <body>
    <div class="box">
      <div class="row-2col">
        <div class="col-left">
          <div class="header-left">
            <img src="${logoUrl}" alt="Logo" />
            <div class="header-title">
              PEMERINTAH<br/>KABUPATEN TAPANULI<br/>SELATAN
            </div>
          </div>
        </div>
        <div class="col-right">
          <div class="header-right">
            SURAT PENGESAHAN BELANJA (SPB)<br/>
            ${esc((item.nm_skpd || "").toUpperCase())}
          </div>
        </div>
      </div>

      <div class="row-2col">
        <div class="col-left" style="vertical-align:top;">
          <table class="meta-table">
            <tr>
              <td class="meta-label">Nomor Pengajuan</td>
              <td class="meta-colon">:</td>
              <td>${esc(item.no_sp3b)}</td>
            </tr>
            <tr>
              <td class="meta-label">Tanggal</td>
              <td class="meta-colon">:</td>
              <td>${esc(formatTanggalPanjang(item.tgl_sp3b))}</td>
            </tr>
            <tr>
              <td class="meta-label">Organisasi</td>
              <td class="meta-colon">:</td>
              <td>${esc(orgLabel)}</td>
            </tr>
          </table>
        </div>
        <div class="col-right" style="vertical-align:top;">
          <table class="meta-table">
            <tr>
              <td class="meta-label">Nama BUD/Kuasa BUD</td>
              <td class="meta-colon">:</td>
              <td>${esc(budNama || "-")}</td>
            </tr>
            <tr>
              <td class="meta-label">Tanggal</td>
              <td class="meta-colon">:</td>
              <td>${esc(formatTanggalPanjang(item.tgl_sp2b))}</td>
            </tr>
            <tr>
              <td class="meta-label">Nomor</td>
              <td class="meta-colon">:</td>
              <td>${esc(item.no_sp2b)}</td>
            </tr>
            <tr>
              <td class="meta-label">Tahun Anggaran</td>
              <td class="meta-colon">:</td>
              <td>${item.tahunAnggaran}</td>
            </tr>
          </table>
        </div>
      </div>

      <div class="body-section">
        <table class="angka-table">
          <tr>
            <td colspan="3" style="padding-bottom:6px;">*) Telah disahkan belanja sejumlah :</td>
          </tr>
          <tr style="font-weight:bold;">
            <td style="padding-bottom:14px;">Saldo Awal</td>
            <td class="angka-rp" style="padding-bottom:14px;">Rp.</td>
            <td class="angka-val" style="padding-bottom:14px;">${esc(formatAngkaSpb(saldoAwal))}</td>
          </tr>
          <tr style="font-weight:bold;">
            <td>Belanja</td>
            <td class="angka-rp">Rp.</td>
            <td class="angka-val">${esc(formatAngkaSpb(totalBelanja))}</td>
          </tr>
          <tr>
            <td style="padding-left:14px;">1. Belanja Pegawai</td>
            <td class="angka-rp">Rp.</td>
            <td class="angka-val">${esc(formatAngkaSpb(belanjaPegawai))}</td>
          </tr>
          <tr>
            <td style="padding-left:14px;">2. Belanja Barang dan Jasa</td>
            <td class="angka-rp">Rp.</td>
            <td class="angka-val">${esc(formatAngkaSpb(belanjaBarjas))}</td>
          </tr>
          <tr>
            <td style="padding-left:14px;padding-bottom:14px;">3. Belanja Modal</td>
            <td class="angka-rp" style="padding-bottom:14px;">Rp.</td>
            <td class="angka-val" style="padding-bottom:14px;">${esc(formatAngkaSpb(belanjaModal))}</td>
          </tr>
          <tr style="font-weight:bold;">
            <td>Saldo Akhir</td>
            <td class="angka-rp">Rp.</td>
            <td class="angka-val">${esc(formatAngkaSpb(saldoAkhir))}</td>
          </tr>
        </table>
      </div>

      <div class="footer-section">
        <div class="ttd-box">
          <div>Sipirok, ${esc(formatTanggalPanjang(item.tgl_sp2b))}</div>
          <div style="font-weight:bold;margin-top:2px;">${esc(budJabatan)}</div>
          <div class="ttd-space"></div>
          <div style="font-weight:bold;text-decoration:underline;">${esc(budNama || "..........................................")}</div>
          <div>NIP. ${esc(budNip || "..........................")}</div>
        </div>
      </div>
    </div>
  </body>
</html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 350);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="flex max-h-[95vh] w-full max-w-4xl flex-col rounded-2xl bg-white shadow-2xl">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pratinjau Cetak Surat Pengesahan Belanja (SPB)
            </h3>
            <p className="text-[11px] text-slate-500">
              Nomor: <span className="font-mono font-semibold">{item.no_sp2b}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={selectedBudId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedBudId(id);
                const found = budList.find((b) => b.id === id);
                if (found) {
                  setBudNama(found.nama || "");
                  setBudNip(found.nip || "");
                  setBudJabatan(
                    (found.jabatan || "KUASA BENDAHARA UMUM DAERAH").toUpperCase()
                  );
                }
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              {budList.length === 0 ? (
                <option value="">-- Pilih Pejabat BUD --</option>
              ) : (
                budList.map((b) => (
                  <option key={b.id} value={b.id}>
                    BUD: {b.nama}
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5E0E14] px-4 py-2 text-xs font-bold text-white hover:bg-[#46090E] cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Cetak SPB</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Preview Kertas */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-6">
          <div
            className="mx-auto max-w-[780px] bg-white p-8 shadow-md border border-slate-200 text-black"
            style={{ fontFamily: '"Times New Roman", Times, serif' }}
          >
            <div className="border border-black">
              {/* Baris 1: Kop */}
              <div className="grid grid-cols-2 border-b border-black">
                <div className="border-r border-black p-3 flex items-center gap-3">
                  <img
                    src="/Logo-Tapsel.png"
                    alt="Logo Tapsel"
                    className="w-14 h-auto shrink-0"
                  />
                  <div className="flex-1 text-center font-bold text-sm leading-snug uppercase">
                    PEMERINTAH
                    <br />
                    KABUPATEN TAPANULI
                    <br />
                    SELATAN
                  </div>
                </div>
                <div className="p-3 flex items-center justify-center text-center font-bold text-sm leading-snug uppercase">
                  <div>
                    SURAT PENGESAHAN BELANJA (SPB)
                    <br />
                    {(item.nm_skpd || "").toUpperCase()}
                  </div>
                </div>
              </div>

              {/* Baris 2: Metadata */}
              <div className="grid grid-cols-2 border-b border-black text-xs">
                <div className="border-r border-black p-3 space-y-1">
                  <div className="flex">
                    <span className="w-28 shrink-0">Nomor Pengajuan</span>
                    <span className="w-3 text-center">:</span>
                    <span className="break-all">{item.no_sp3b}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 shrink-0">Tanggal</span>
                    <span className="w-3 text-center">:</span>
                    <span>{formatTanggalPanjang(item.tgl_sp3b)}</span>
                  </div>
                  <div className="flex">
                    <span className="w-28 shrink-0">Organisasi</span>
                    <span className="w-3 text-center">:</span>
                    <span>{orgLabel}</span>
                  </div>
                </div>
                <div className="p-3 space-y-1">
                  <div className="flex">
                    <span className="w-32 shrink-0">Nama BUD/Kuasa BUD</span>
                    <span className="w-3 text-center">:</span>
                    <span>{budNama || "-"}</span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Tanggal</span>
                    <span className="w-3 text-center">:</span>
                    <span>{formatTanggalPanjang(item.tgl_sp2b)}</span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Nomor</span>
                    <span className="w-3 text-center">:</span>
                    <span className="break-all">{item.no_sp2b}</span>
                  </div>
                  <div className="flex">
                    <span className="w-32 shrink-0">Tahun Anggaran</span>
                    <span className="w-3 text-center">:</span>
                    <span>{item.tahunAnggaran}</span>
                  </div>
                </div>
              </div>

              {/* Baris 3: Rincian Angka */}
              <div className="border-b border-black px-6 py-6">
                <div className="ml-16 max-w-md text-xs space-y-1.5">
                  <div className="pb-1">*) Telah disahkan belanja sejumlah :</div>
                  <div className="grid grid-cols-[1fr_36px_130px] font-bold pb-3">
                    <span>Saldo Awal</span>
                    <span>Rp.</span>
                    <span className="text-right">{formatAngkaSpb(saldoAwal)}</span>
                  </div>

                  <div className="grid grid-cols-[1fr_36px_130px] font-bold">
                    <span>Belanja</span>
                    <span>Rp.</span>
                    <span className="text-right">{formatAngkaSpb(totalBelanja)}</span>
                  </div>
                  <div className="grid grid-cols-[1fr_36px_130px]">
                    <span className="pl-3">1. Belanja Pegawai</span>
                    <span>Rp.</span>
                    <span className="text-right">
                      {formatAngkaSpb(belanjaPegawai)}
                    </span>
                  </div>
                  <div className="grid grid-cols-[1fr_36px_130px]">
                    <span className="pl-3">2. Belanja Barang dan Jasa</span>
                    <span>Rp.</span>
                    <span className="text-right">
                      {formatAngkaSpb(belanjaBarjas)}
                    </span>
                  </div>
                  <div className="grid grid-cols-[1fr_36px_130px] pb-3">
                    <span className="pl-3">3. Belanja Modal</span>
                    <span>Rp.</span>
                    <span className="text-right">
                      {formatAngkaSpb(belanjaModal)}
                    </span>
                  </div>

                  <div className="grid grid-cols-[1fr_36px_130px] font-bold">
                    <span>Saldo Akhir</span>
                    <span>Rp.</span>
                    <span className="text-right">{formatAngkaSpb(saldoAkhir)}</span>
                  </div>
                </div>
              </div>

              {/* Baris 4: Tanda Tangan */}
              <div className="px-10 py-6 flex justify-end">
                <div className="w-64 text-center text-xs">
                  <div>Sipirok, {formatTanggalPanjang(item.tgl_sp2b)}</div>
                  <div className="font-bold mt-0.5">{budJabatan}</div>
                  <div className="h-14" />
                  <div className="font-bold underline">
                    {budNama || ".........................................."}
                  </div>
                  <div>NIP. {budNip || ".........................."}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
