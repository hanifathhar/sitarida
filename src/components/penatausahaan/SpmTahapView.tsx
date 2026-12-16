"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ClipboardCheck,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Clock,
  RotateCcw,
  FileText,
} from "lucide-react";
import ActionBanner, { ActionFeedback } from "@/components/ui/ActionBanner";
import PaginationBar from "@/components/ui/PaginationBar";
import { formatTanggal } from "@/lib/utils";
import type { SpmTahapStage } from "@/modules/penatausahaan/spm.service";

interface SpmTahapItem {
  id: string;
  tahunAnggaran: number;
  no_spm: string;
  tgl_spm: string;
  no_spp: string;
  tgl_spp: string | null;
  kd_skpd: string;
  nm_skpd: string;
  kd_unit: string | null;
  nm_unit: string | null;
  jenis_spm: string;
  keperluan: string;
  nilai: number;
  nilai_potongan: number;
  nilai_bersih: number;
  status: string;
  status_pemeriksaan: string;
  no_reg_pemeriksaan: string;
  tgl_pemeriksaan: string | null;
  pemeriksaNama: string;
  catatan_pemeriksaan: string;
  status_verifikasi: string;
  tgl_verifikasi: string | null;
  verifikatorNama: string;
  catatan_verifikasi: string;
  status_persetujuan: string;
  tgl_persetujuan: string | null;
  penyetujuNama: string;
  catatan_persetujuan: string;
  hasSp2d: boolean;
  no_sp2d: string | null;
}

const STAGE_META: Record<
  SpmTahapStage,
  {
    title: string;
    subtitle: string;
    doneStatus: string;
    doneLabel: string;
    approveBtn: string;
    icon: any;
  }
> = {
  PEMERIKSAAN: {
    title: "Pemeriksaan SPM (Tahap 1)",
    subtitle:
      "Pemberian nomor register pemeriksaan dan tanggal pemeriksaan untuk SPM UP, GU, TU, GU Nihil, dan TU Nihil.",
    doneStatus: "DIPERIKSA",
    doneLabel: "Diperiksa",
    approveBtn: "Simpan & Lulus Pemeriksaan",
    icon: ClipboardCheck,
  },
  VERIFIKASI: {
    title: "Verifikasi SPM (Tahap 2)",
    subtitle:
      "Verifikasi kelengkapan dan keabsahan SPM UP, GU, TU, GU Nihil, dan TU Nihil yang telah lulus pemeriksaan.",
    doneStatus: "DIVERIFIKASI",
    doneLabel: "Diverifikasi",
    approveBtn: "Verifikasi SPM",
    icon: ShieldCheck,
  },
  PERSETUJUAN: {
    title: "Persetujuan SPM (Tahap 3)",
    subtitle:
      "Persetujuan akhir SPM UP, GU, TU, GU Nihil, dan TU Nihil sebelum dapat diproses ke pembuatan SP2D.",
    doneStatus: "DISETUJUI",
    doneLabel: "Disetujui",
    approveBtn: "Setujui SPM (Siap SP2D)",
    icon: CheckCircle2,
  },
};

function formatRupiah(val: number) {
  return "Rp " + Math.round(val || 0).toLocaleString("id-ID");
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function SpmTahapView({ stage }: { stage: SpmTahapStage }) {
  const meta = STAGE_META[stage];
  const StageIcon = meta.icon;

  const [items, setItems] = useState<SpmTahapItem[]>([]);
  const [nextNoReg, setNextNoReg] = useState("");
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  const [search, setSearch] = useState("");
  const [jenisFilter, setJenisFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const [selected, setSelected] = useState<SpmTahapItem | null>(null);
  const [noRegInput, setNoRegInput] = useState("");
  const [tanggalInput, setTanggalInput] = useState(todayIsoDate());
  const [catatanInput, setCatatanInput] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        stage,
        jenis_spm: jenisFilter,
        statusFilter,
      });
      if (search.trim()) params.append("q", search.trim());

      const res = await fetch(`/api/penatausahaan/spm/tahap?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setItems(json.data.items || []);
        setNextNoReg(json.data.nextNoRegPemeriksaan || "");
      } else {
        setFeedback({
          type: "error",
          message: json.error || "Gagal memuat data antrean SPM.",
        });
      }
    } catch {
      setFeedback({
        type: "error",
        message: "Kesalahan jaringan saat memuat data SPM.",
      });
    } finally {
      setLoading(false);
    }
  }, [stage, jenisFilter, statusFilter, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getStageStatus = useCallback(
    (r: SpmTahapItem) => {
      if (stage === "PEMERIKSAAN") return r.status_pemeriksaan || "BELUM";
      if (stage === "VERIFIKASI") return r.status_verifikasi || "BELUM";
      return r.status_persetujuan || "BELUM";
    },
    [stage]
  );

  const stats = useMemo(() => {
    let belum = 0;
    let selesai = 0;
    let ditolak = 0;
    for (const r of items) {
      const st = getStageStatus(r);
      if (st === meta.doneStatus) selesai++;
      else if (st === "DITOLAK") ditolak++;
      else belum++;
    }
    return { total: items.length, belum, selesai, ditolak };
  }, [items, getStageStatus, meta.doneStatus]);

  const totalPages = Math.max(1, Math.ceil(items.length / limit));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * limit;
    return items.slice(start, start + limit);
  }, [items, safePage, limit]);

  const openModal = (r: SpmTahapItem) => {
    setSelected(r);
    setNoRegInput(r.no_reg_pemeriksaan || nextNoReg);
    const existingDate =
      stage === "PEMERIKSAAN"
        ? r.tgl_pemeriksaan
        : stage === "VERIFIKASI"
          ? r.tgl_verifikasi
          : r.tgl_persetujuan;
    setTanggalInput(
      existingDate ? new Date(existingDate).toISOString().slice(0, 10) : todayIsoDate()
    );
    const existingCatatan =
      stage === "PEMERIKSAAN"
        ? r.catatan_pemeriksaan
        : stage === "VERIFIKASI"
          ? r.catatan_verifikasi
          : r.catatan_persetujuan;
    setCatatanInput(existingCatatan || "");
  };

  const handleAction = async (action: "APPROVE" | "REJECT" | "CANCEL", targetId?: string) => {
    const id = targetId || selected?.id;
    if (!id) return;

    if (action === "REJECT" && !catatanInput.trim()) {
      setFeedback({
        type: "error",
        message: "Catatan alasan penolakan wajib diisi.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/penatausahaan/spm/tahap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          stage,
          action,
          no_reg_pemeriksaan: stage === "PEMERIKSAAN" ? noRegInput : undefined,
          tanggal: tanggalInput,
          catatan: catatanInput,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({
          type: "error",
          message: json.error || "Gagal memproses tahap SPM.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message:
          action === "APPROVE"
            ? `${meta.title} berhasil diproses.`
            : action === "REJECT"
              ? "Dokumen SPM ditolak/dikembalikan."
              : "Status tahap SPM berhasil dibatalkan.",
      });
      setSelected(null);
      fetchData();
    } catch {
      setFeedback({
        type: "error",
        message: "Kesalahan jaringan saat memproses SPM.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const renderBadge = (status: string, okValue: string, labelOk: string) => {
    if (status === okValue) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          {labelOk}
        </span>
      );
    }
    if (status === "DITOLAK") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">
          <XCircle className="w-3 h-3" />
          Ditolak
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
        <Clock className="w-3 h-3" />
        Menunggu
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {feedback && (
        <ActionBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="p-2.5 rounded-xl bg-gradient-to-r from-[#5E0E14] to-[#991B1B] text-white shadow-xs shrink-0">
            <StageIcon className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-slate-900">{meta.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{meta.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Segarkan</span>
        </button>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total SPM</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</div>
        </div>
        <div className="bg-amber-50/70 p-4 rounded-xl border border-amber-200 shadow-2xs">
          <div className="text-[11px] font-bold text-amber-800 uppercase">Menunggu Proses</div>
          <div className="text-2xl font-extrabold text-amber-900 mt-1">{stats.belum}</div>
        </div>
        <div className="bg-emerald-50/70 p-4 rounded-xl border border-emerald-200 shadow-2xs">
          <div className="text-[11px] font-bold text-emerald-800 uppercase">{meta.doneLabel}</div>
          <div className="text-2xl font-extrabold text-emerald-900 mt-1">{stats.selesai}</div>
        </div>
        <div className="bg-red-50/70 p-4 rounded-xl border border-red-200 shadow-2xs">
          <div className="text-[11px] font-bold text-red-800 uppercase">Ditolak</div>
          <div className="text-2xl font-extrabold text-red-900 mt-1">{stats.ditolak}</div>
        </div>
      </div>

      {/* Filter & Tabel */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari No. SPM, No. SPP, SKPD, No. Reg..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={jenisFilter}
              onChange={(e) => {
                setJenisFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white"
            >
              <option value="ALL">Semua Jenis (UP/GU/TU/Nihil)</option>
              <option value="UP">SPM-UP</option>
              <option value="GU">SPM-GU</option>
              <option value="TU">SPM-TU</option>
              <option value="GU_NIHIL">SPM-GU NIHIL</option>
              <option value="TU_NIHIL">SPM-TU NIHIL</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white"
            >
              <option value="ALL">Semua Status</option>
              <option value="BELUM">Menunggu</option>
              <option value={meta.doneStatus}>{meta.doneLabel}</option>
              <option value="DITOLAK">Ditolak</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#5E0E14] text-white uppercase text-[11px]">
              <tr>
                <th className="px-3 py-3 text-center w-12">No</th>
                <th className="px-3 py-3">Nomor &amp; Tgl SPM</th>
                <th className="px-3 py-3">Perangkat Daerah (SKPD)</th>
                <th className="px-3 py-3">Jenis &amp; Keperluan</th>
                <th className="px-3 py-3 text-right">Nilai Bersih</th>
                <th className="px-3 py-3">Progres 3 Tahap</th>
                <th className="px-3 py-3 text-center w-40">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Memuat data antrean SPM...
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    Tidak ada dokumen SPM pada tahap ini.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((r, idx) => {
                  const rowNo = (safePage - 1) * limit + idx + 1;
                  const curStatus = getStageStatus(r);
                  const canCancel =
                    curStatus === meta.doneStatus &&
                    !r.hasSp2d &&
                    ((stage === "PEMERIKSAAN" && r.status_verifikasi !== "DIVERIFIKASI") ||
                      (stage === "VERIFIKASI" && r.status_persetujuan !== "DISETUJUI") ||
                      stage === "PERSETUJUAN");

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80 align-top">
                      <td className="px-3 py-3 text-center font-mono font-bold text-slate-500">
                        {rowNo}
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-mono font-bold text-[#5E0E14]">{r.no_spm}</div>
                        <div className="text-[11px] text-slate-500">
                          Tgl: {formatTanggal(r.tgl_spm)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          SPP: {r.no_spp}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-mono text-[11px] font-bold text-slate-600">
                          {r.kd_skpd}
                        </div>
                        <div className="font-semibold text-slate-800">{r.nm_skpd}</div>
                      </td>
                      <td className="px-3 py-3 max-w-xs">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-300 font-extrabold text-[10px] mb-1">
                          {r.jenis_spm}
                        </span>
                        <div className="text-slate-700 line-clamp-2">{r.keperluan}</div>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-extrabold text-emerald-800 whitespace-nowrap">
                        {formatRupiah(r.nilai_bersih)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-start gap-1">
                          {[
                            {
                              label: "Periksa",
                              status: r.status_pemeriksaan,
                              okVal: "DIPERIKSA",
                            },
                            {
                              label: "Verif",
                              status: r.status_verifikasi,
                              okVal: "DIVERIFIKASI",
                            },
                            {
                              label: "Setuju",
                              status: r.status_persetujuan,
                              okVal: "DISETUJUI",
                            },
                          ].map((step, sIdx, arr) => {
                            const isOk = step.status === step.okVal;
                            const isReject = step.status === "DITOLAK";
                            const prevOk =
                              sIdx === 0 ||
                              (sIdx === 1 && r.status_pemeriksaan === "DIPERIKSA") ||
                              (sIdx === 2 && r.status_verifikasi === "DIVERIFIKASI");
                            return (
                              <React.Fragment key={step.label}>
                                <div className="flex flex-col items-center min-w-[46px]">
                                  <div
                                    className={`w-5 h-5 rounded-full flex items-center justify-center border ${isOk
                                        ? "bg-emerald-500 border-emerald-600 text-white"
                                        : isReject
                                          ? "bg-red-500 border-red-600 text-white"
                                          : prevOk
                                            ? "bg-amber-100 border-amber-400 text-amber-700"
                                            : "bg-slate-100 border-slate-300 text-slate-400"
                                      }`}
                                    title={`${step.label}: ${isOk ? "Selesai" : isReject ? "Ditolak" : "Menunggu"
                                      }`}
                                  >
                                    {isOk ? (
                                      <CheckCircle2 className="w-3 h-3" />
                                    ) : isReject ? (
                                      <XCircle className="w-3 h-3" />
                                    ) : (
                                      <Clock className="w-3 h-3" />
                                    )}
                                  </div>
                                  <span
                                    className={`text-[10px] mt-1 font-bold ${isOk
                                        ? "text-emerald-700"
                                        : isReject
                                          ? "text-red-700"
                                          : prevOk
                                            ? "text-amber-800"
                                            : "text-slate-400"
                                      }`}
                                  >
                                    {step.label}
                                  </span>
                                </div>
                                {sIdx < arr.length - 1 && (
                                  <div
                                    className={`h-0.5 w-5 mt-2.5 rounded-full ${isOk ? "bg-emerald-500" : "bg-slate-200"
                                      }`}
                                  />
                                )}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal(r)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${curStatus === meta.doneStatus
                              ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
                              : "bg-[#5E0E14] hover:bg-[#46090E] text-white"
                              }`}
                          >
                            <FileText className="w-3 h-3" />
                            <span>{curStatus === meta.doneStatus ? "Detail" : "Proses"}</span>
                          </button>

                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => handleAction("CANCEL", r.id)}
                              disabled={submitting}
                              title="Batalkan status tahap ini"
                              className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          page={safePage}
          totalPages={totalPages}
          total={items.length}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>

      {/* Modal Proses Tahap */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden border border-slate-200">
            <div className="bg-[#5E0E14] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold">{meta.title}</h3>
                <p className="text-[11px] text-amber-100 mt-0.5 font-mono">
                  {selected.no_spm} • {selected.jenis_spm}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-white/80 hover:text-white text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div>
                  <span className="text-slate-500">SKPD:</span>{" "}
                  <strong className="text-slate-900">
                    [{selected.kd_skpd}] {selected.nm_skpd}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">Keperluan:</span>{" "}
                  <span className="text-slate-800">{selected.keperluan}</span>
                </div>
                <div>
                  <span className="text-slate-500">Nilai Bersih:</span>{" "}
                  <strong className="text-emerald-800 font-mono">
                    {formatRupiah(selected.nilai_bersih)}
                  </strong>
                </div>
                {stage !== "PEMERIKSAAN" && selected.no_reg_pemeriksaan && (
                  <div className="pt-1 border-t border-slate-200 text-slate-700">
                    No. Reg Pemeriksaan:{" "}
                    <strong className="font-mono text-[#5E0E14]">
                      {selected.no_reg_pemeriksaan}
                    </strong>{" "}
                    ({formatTanggal(selected.tgl_pemeriksaan)})
                  </div>
                )}
              </div>

              {stage === "PEMERIKSAAN" && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nomor Register Pemeriksaan *
                  </label>
                  <input
                    type="text"
                    value={noRegInput}
                    onChange={(e) => setNoRegInput(e.target.value)}
                    placeholder="Contoh: REG-SPM/0001/2026"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono font-bold"
                  />
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Tanggal{" "}
                  {stage === "PEMERIKSAAN"
                    ? "Pemeriksaan"
                    : stage === "VERIFIKASI"
                      ? "Verifikasi"
                      : "Persetujuan"}{" "}
                  *
                </label>
                <input
                  type="date"
                  value={tanggalInput}
                  onChange={(e) => setTanggalInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan / Keterangan (wajib jika ditolak)
                </label>
                <textarea
                  rows={3}
                  value={catatanInput}
                  onChange={(e) => setCatatanInput(e.target.value)}
                  placeholder="Catatan hasil pemeriksaan/verifikasi/persetujuan atau alasan penolakan..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold cursor-pointer"
                >
                  Tutup
                </button>
                {!selected.hasSp2d && (
                  <>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleAction("REJECT")}
                      className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold cursor-pointer disabled:opacity-50"
                    >
                      Tolak / Kembalikan
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleAction("APPROVE")}
                      className="px-4 py-2 rounded-xl bg-[#5E0E14] hover:bg-[#46090E] text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {submitting ? "Menyimpan..." : meta.approveBtn}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
