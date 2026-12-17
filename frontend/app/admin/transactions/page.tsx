"use client";

import { useEffect, useState } from "react";
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Check,
  X,
  RefreshCw,
} from "lucide-react";
import { adminTransactionsApi } from "@/lib/api";
import { Transaction } from "@/types";
import { formatDateWIB, formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [approvalNotes, setApprovalNotes] = useState<string>("");
  const [rejectionReason, setRejectionReason] = useState<string>("");
  const [isRejecting, setIsRejecting] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string>("");

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const res = await adminTransactionsApi.list({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: searchQuery || undefined,
      });
      setTransactions(res || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadTransactions();
  };

  const openDetail = async (id: string) => {
    try {
      setActionError("");
      setIsRejecting(false);
      setApprovalNotes("");
      setRejectionReason("");
      const tx = await adminTransactionsApi.getById(id);
      setSelectedTx(tx);
    } catch (err: any) {
      alert(err.message || "Gagal memuat detail transaksi");
    }
  };

  const handleApprove = async () => {
    if (!selectedTx) return;
    setProcessing(true);
    setActionError("");

    try {
      await adminTransactionsApi.approve(selectedTx.id, { notes: approvalNotes });
      await openDetail(selectedTx.id);
      await loadTransactions();
      alert(`Transaksi #${selectedTx.code} berhasil disetujui! Paket pengguna telah aktif.`);
    } catch (err: any) {
      setActionError(err.message || "Gagal menyetujui transaksi");
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedTx) return;
    if (!rejectionReason.trim()) {
      setActionError("Alasan penolakan pembayaran wajib diisi.");
      return;
    }

    setProcessing(true);
    setActionError("");

    try {
      await adminTransactionsApi.reject(selectedTx.id, { reason: rejectionReason });
      await openDetail(selectedTx.id);
      await loadTransactions();
      setIsRejecting(false);
      alert(`Transaksi #${selectedTx.code} ditolak. Notifikasi telah dikirim ke WhatsApp pengguna.`);
    } catch (err: any) {
      setActionError(err.message || "Gagal menolak transaksi");
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending_payment":
        return (
          <Badge variant="warning" className="text-[10px]">
            <Clock className="w-3 h-3 mr-1" />
            Menunggu Bayar
          </Badge>
        );
      case "waiting_verification":
        return (
          <Badge
            variant="default"
            className="text-sky-700 bg-sky-50 border-sky-200 text-[10px] font-bold animate-pulse"
          >
            <Clock className="w-3 h-3 mr-1" />
            Perlu Verifikasi
          </Badge>
        );
      case "paid":
        return (
          <Badge variant="success" className="text-[10px]">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Lunas (Disetujui)
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="destructive" className="text-[10px]">
            <XCircle className="w-3 h-3 mr-1" />
            Ditolak
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="secondary" className="text-[10px]">
            Dibatalkan
          </Badge>
        );
      case "expired":
        return (
          <Badge variant="secondary" className="text-[10px]">
            Kedaluwarsa
          </Badge>
        );
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            Administrator
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Kelola Transaksi
          </h1>
          <p className="text-xs sm:text-sm text-muted-text mt-1">
            Verifikasi bukti transfer manual dan pantau riwayat pembayaran pelanggan.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadTransactions} className="self-start sm:self-auto">
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Segarkan</span>
        </Button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-sage-200/70 shadow-card">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {[
            { id: "all", label: "Semua" },
            { id: "waiting_verification", label: "Perlu Verifikasi" },
            { id: "pending_payment", label: "Menunggu Bayar" },
            { id: "paid", label: "Lunas" },
            { id: "rejected", label: "Ditolak" },
            { id: "expired", label: "Kedaluwarsa" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-sage-600 text-white"
                  : "text-muted-text hover:text-ink hover:bg-sage-100/70"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="relative md:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kode / nama / WA..."
            className="w-full text-base sm:text-xs pl-9 pr-3 py-2 rounded-xl border border-sage-200 outline-none focus:border-sage-600 focus:ring-2 focus:ring-sage-600/20"
          />
        </form>
      </div>

      {/* Transactions Card */}
      <Card noPadding className="overflow-hidden">
        {loading ? (
          <div className="text-center py-16 text-xs text-muted-text">
            Memuat data transaksi...
          </div>
        ) : !transactions.length ? (
          <div className="text-center py-16 text-xs text-muted-text">
            Tidak ada data transaksi yang sesuai filter.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-sage-50/90 border-b border-sage-200/70 text-sage-700 font-bold uppercase text-[11px] tracking-[0.08em]">
                  <tr>
                    <th className="py-3.5 px-5">Kode</th>
                    <th className="py-3.5 px-4">Pengguna &amp; WA</th>
                    <th className="py-3.5 px-4">Paket</th>
                    <th className="py-3.5 px-4">Metode</th>
                    <th className="py-3.5 px-4">Total Tagihan</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Waktu Dibuat</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sage-100">
                  {transactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className={`hover:bg-sage-50/50 transition-colors ${
                        tx.status === "waiting_verification" ? "bg-sky-50/30" : ""
                      }`}
                    >
                      <td className="py-3.5 px-5 font-mono font-bold text-ink">{tx.code}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-ink">{tx.user_name || "User"}</div>
                        <div className="text-[11px] text-muted-text font-mono">+{tx.user_phone}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-ink">{tx.plan_name}</td>
                      <td className="py-3.5 px-4 text-muted-text">{tx.payment_method_name}</td>
                      <td className="py-3.5 px-4 font-extrabold text-sage-700">
                        {formatRupiah(tx.total_amount)}
                      </td>
                      <td className="py-3.5 px-4">{getStatusBadge(tx.status)}</td>
                      <td className="py-3.5 px-4 text-muted-text font-mono">
                        {formatDateWIB(tx.created_at)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          variant={tx.status === "waiting_verification" ? "primary" : "secondary"}
                          size="xs"
                          onClick={() => openDetail(tx.id)}
                        >
                          Tinjau
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card View */}
            <div className="lg:hidden divide-y divide-sage-100">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className={`p-4 sm:p-5 space-y-3 ${
                    tx.status === "waiting_verification" ? "bg-sky-50/20" : "bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono font-bold text-xs text-ink">#{tx.code}</span>
                    {getStatusBadge(tx.status)}
                  </div>

                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-extrabold text-sm text-ink truncate">
                        {tx.user_name || "User"} • Paket {tx.plan_name}
                      </div>
                      <div className="text-[11px] text-muted-text mt-0.5">
                        +{tx.user_phone} • {tx.payment_method_name}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-base text-sage-700">
                        {formatRupiah(tx.total_amount)}
                      </div>
                      <div className="text-[10px] text-muted-text font-mono">
                        {formatDateWIB(tx.created_at)}
                      </div>
                    </div>
                  </div>

                  <Button
                    variant={tx.status === "waiting_verification" ? "primary" : "outline"}
                    size="sm"
                    onClick={() => openDetail(tx.id)}
                    className="w-full text-xs"
                  >
                    Tinjau Transaksi
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* Review & Verification Dialog */}
      <Dialog open={Boolean(selectedTx)} onOpenChange={(open) => !open && setSelectedTx(null)} maxWidth="max-w-2xl">
        <DialogContent>
          {selectedTx ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-base font-extrabold flex flex-wrap items-center gap-2.5">
                  <span>Tinjau Transaksi #{selectedTx.code}</span>
                  <div>{getStatusBadge(selectedTx.status)}</div>
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Dibuat pada {formatDateWIB(selectedTx.created_at)} • Batas:{" "}
                  {formatDateWIB(selectedTx.expires_at)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200/70">
                    <span className="text-[10px] text-muted-text uppercase font-bold">
                      Data Pengguna
                    </span>
                    <div className="font-bold text-sm text-ink mt-1">{selectedTx.user_name}</div>
                    <div className="text-muted-text mt-0.5">WhatsApp: {selectedTx.user_phone}</div>
                    <div className="text-muted-text text-[10px] mt-1 font-mono">
                      ID: {selectedTx.user_id}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200/70">
                    <span className="text-[10px] text-muted-text uppercase font-bold">
                      Ringkasan Biaya
                    </span>
                    <div className="flex justify-between mt-1 text-muted-text">
                      <span>Paket {selectedTx.plan_name}:</span>
                      <span className="text-ink font-semibold">
                        {formatRupiah(selectedTx.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between text-muted-text">
                      <span>Biaya Layanan:</span>
                      <span className="text-ink font-semibold">
                        {formatRupiah(selectedTx.fee_amount)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1.5 mt-1 border-t border-sage-200 font-extrabold text-sm text-sage-700">
                      <span>Total Tagihan:</span>
                      <span>{formatRupiah(selectedTx.total_amount)}</span>
                    </div>
                  </div>
                </div>

                {/* Proofs Review */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-ink block">
                    Foto Bukti Pembayaran dari User:
                  </span>

                  {!selectedTx.proofs || selectedTx.proofs.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-dashed border-sage-300 text-center text-xs text-muted-text">
                      User belum mengunggah foto bukti pembayaran.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedTx.proofs.map((proof) => (
                        <div
                          key={proof.id}
                          className="p-3.5 rounded-2xl border border-sage-200 bg-white space-y-2.5"
                        >
                          <div className="flex items-center justify-between text-xs gap-2">
                            <span className="font-bold text-ink truncate">{proof.file_name}</span>
                            <span className="text-[10px] text-muted-text shrink-0">
                              {formatDateWIB(proof.created_at)}
                            </span>
                          </div>

                          {proof.notes ? (
                            <div className="text-xs bg-sage-50 p-2.5 rounded-xl border border-sage-100 text-muted-text">
                              Catatan user: &quot;{proof.notes}&quot;
                            </div>
                          ) : null}

                          <div className="relative rounded-xl overflow-hidden border border-sage-200 bg-sage-50/50 flex items-center justify-center p-2">
                            <img
                              src={proof.file_path}
                              alt="Bukti Transfer"
                              className="max-h-72 object-contain rounded-lg"
                            />
                          </div>

                          <div className="flex justify-end">
                            <a
                              href={proof.file_path}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-sage-700 font-bold hover:underline flex items-center gap-1"
                            >
                              <span>Buka Ukuran Penuh</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {selectedTx.rejection_reason ? (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                    <span className="font-bold">Alasan Ditolak Sebelumnya:</span>
                    <p className="mt-0.5">{selectedTx.rejection_reason}</p>
                  </div>
                ) : null}

                {selectedTx.admin_notes ? (
                  <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200 text-xs text-muted-text">
                    <span className="font-bold text-ink">Catatan Admin:</span>
                    <p className="mt-0.5">{selectedTx.admin_notes}</p>
                  </div>
                ) : null}

                {selectedTx.status !== "paid" ? (
                  <div className="pt-3 border-t border-sage-100 space-y-3">
                    <span className="text-xs font-bold text-ink block">
                      Aksi Verifikasi Admin:
                    </span>

                    {actionError ? (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                        {actionError}
                      </div>
                    ) : null}

                    {isRejecting ? (
                      <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 space-y-2.5 text-xs">
                        <label className="font-bold text-rose-900 block">
                          Masukkan Alasan Penolakan Pembayaran:
                        </label>
                        <textarea
                          rows={2}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Misal: Nominal tidak sesuai, bukti transfer buram/tidak terbaca..."
                          className="w-full p-2.5 text-base sm:text-xs rounded-xl border border-rose-300 outline-none focus:border-rose-500 bg-white"
                        />
                        <div className="flex justify-end gap-2 pt-1">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => setIsRejecting(false)}
                            disabled={processing}
                          >
                            Batal
                          </Button>
                          <Button
                            size="xs"
                            variant="destructive"
                            onClick={handleReject}
                            isLoading={processing}
                          >
                            Konfirmasi Tolak
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={approvalNotes}
                          onChange={(e) => setApprovalNotes(e.target.value)}
                          placeholder="Catatan persetujuan admin (opsional)"
                          className="w-full text-base sm:text-xs px-3.5 py-2 rounded-xl border border-sage-200 outline-none focus:border-sage-600 focus:ring-2 focus:ring-sage-600/20"
                        />

                        <div className="flex flex-col sm:flex-row gap-2 justify-end pt-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsRejecting(true)}
                            disabled={processing}
                            className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Tolak Pembayaran</span>
                          </Button>

                          <Button
                            variant="primary"
                            size="sm"
                            onClick={handleApprove}
                            isLoading={processing}
                            className="bg-emerald-600 hover:bg-emerald-700 text-xs"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Setujui &amp; Aktifkan Paket</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Transaksi ini telah diverifikasi dan disetujui. Paket telah aktif.
                    </span>
                  </div>
                )}
              </div>

              <DialogFooter className="pt-4">
                <Button size="sm" variant="secondary" onClick={() => setSelectedTx(null)}>
                  Tutup
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
