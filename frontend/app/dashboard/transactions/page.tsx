"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ReceiptText,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Upload,
  Copy,
  Check,
  CreditCard,
  QrCode,
  ExternalLink,
  ShieldCheck,
  Image as ImageIcon,
  X,
  FileCheck2,
} from "lucide-react";
import { transactionsApi, uploadsApi } from "@/lib/api";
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

function getTxPaymentInfo(tx: Transaction) {
  let bankName = tx.bank_name || "";
  let accountNumber = tx.account_number || "";
  let accountName = tx.account_name || "";
  let qrisUrl = tx.qris_image_url || "";

  if ((!bankName || !accountNumber) && tx.payment_method_details) {
    const details = tx.payment_method_details;
    if (details.includes("Bank:")) {
      const parts = details.split("|").map((p) => p.trim());
      parts.forEach((p) => {
        if (p.startsWith("Bank:")) bankName = bankName || p.replace("Bank:", "").trim();
        if (p.startsWith("No. Rekening:")) accountNumber = accountNumber || p.replace("No. Rekening:", "").trim();
        if (p.startsWith("Atas Nama:")) accountName = accountName || p.replace("Atas Nama:", "").trim();
      });
    } else if (details.includes("QRIS:")) {
      const parts = details.split("|").map((p) => p.trim());
      parts.forEach((p) => {
        if (p.startsWith("QRIS:")) qrisUrl = qrisUrl || p.replace("QRIS:", "").trim();
        if (p.startsWith("Penerima:")) accountName = accountName || p.replace("Penerima:", "").trim();
      });
    }
  }

  return { bankName, accountNumber, accountName, qrisUrl };
}

function UserTransactionsPageContent() {
  const searchParams = useSearchParams();
  const highlightedId = searchParams.get("id");
  const isNewTx = searchParams.get("new") === "1";

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [copiedKey, setCopiedKey] = useState<string>("");

  const [proofFile, setProofFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [proofNotes, setProofNotes] = useState<string>("");
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string>("");
  const [uploadSuccess, setUploadSuccess] = useState<string>("");
  const [cancelling, setCancelling] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const data = await transactionsApi.list();
      setTransactions(data || []);

      if (highlightedId) {
        openDetail(highlightedId);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightedId]);

  useEffect(() => {
    if (!proofFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(proofFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  const openDetail = async (id: string) => {
    try {
      setUploadError("");
      setUploadSuccess("");
      setProofFile(null);
      setProofNotes("");
      const tx = await transactionsApi.getById(id);
      setSelectedTx(tx);
    } catch (err: any) {
      alert(err.message || "Gagal memuat detail transaksi");
    }
  };

  const handleCopyText = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  };

  const handleUploadProof = async () => {
    if (!selectedTx || !proofFile) {
      setUploadError("Silakan pilih file foto bukti transfer terlebih dahulu");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const upRes = await uploadsApi.uploadProof(proofFile);
      if (!upRes || !upRes.url) {
        throw new Error("Gagal mengunggah file bukti pembayaran");
      }

      await transactionsApi.uploadProof(selectedTx.id, {
        file_path: upRes.url,
        file_name: upRes.file_name || proofFile.name,
        file_size: upRes.file_size || proofFile.size,
        mime_type: proofFile.type,
        notes: proofNotes,
      });

      await openDetail(selectedTx.id);
      await loadTransactions();
      setProofFile(null);
      setProofNotes("");
      setUploadSuccess("Bukti pembayaran berhasil diunggah! Menunggu verifikasi admin.");
    } catch (err: any) {
      setUploadError(err.message || "Gagal mengirim bukti transfer");
    } finally {
      setUploading(false);
    }
  };

  const handleCancelTx = async () => {
    if (!selectedTx) return;
    if (!confirm(`Apakah Anda yakin ingin membatalkan transaksi #${selectedTx.code}?`)) {
      return;
    }

    setCancelling(true);
    try {
      await transactionsApi.cancel(selectedTx.id);
      setSelectedTx(null);
      await loadTransactions();
    } catch (err: any) {
      alert(err.message || "Gagal membatalkan transaksi");
    } finally {
      setCancelling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending_payment":
        return (
          <Badge variant="warning">
            <Clock className="w-3 h-3 mr-1" />
            Menunggu Pembayaran
          </Badge>
        );
      case "waiting_verification":
        return (
          <Badge variant="default" className="bg-sky-50 text-sky-700 border-sky-200">
            <Clock className="w-3 h-3 mr-1" />
            Menunggu Verifikasi Admin
          </Badge>
        );
      case "paid":
        return (
          <Badge variant="success">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Lunas / Aktif
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="error">
            <AlertCircle className="w-3 h-3 mr-1" />
            Bukti Ditolak
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="outline">
            <XCircle className="w-3 h-3 mr-1" />
            Dibatalkan
          </Badge>
        );
      case "expired":
        return (
          <Badge variant="outline">
            <Clock className="w-3 h-3 mr-1" />
            Kedaluwarsa
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 pb-28 md:pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
            Pembayaran
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Riwayat Transaksi
          </h1>
          <p className="text-xs sm:text-sm text-muted-text mt-1">
            Daftar transaksi langganan dan status verifikasi bukti pembayaran manual Anda.
          </p>
        </div>
        <Link href="/pricing" className="shrink-0">
          <Button size="sm" className="w-full sm:w-auto">
            Upgrade / Perpanjang Paket
          </Button>
        </Link>
      </div>

      {isNewTx ? (
        <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200 text-xs text-ink flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-sage-700 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Pesanan Langganan Berhasil Dibuat!</div>
            <div className="text-muted-text mt-0.5 leading-relaxed">
              Silakan lakukan transfer sesuai rincian rekening di bawah ini dan unggah foto bukti transfer agar akun Anda segera diverifikasi oleh admin.
            </div>
          </div>
        </div>
      ) : null}

      <Card noPadding className="overflow-hidden">
        {loading ? (
          <div className="text-center py-16 text-xs text-muted-text">
            Memuat data transaksi...
          </div>
        ) : !transactions.length ? (
          <div className="relative text-center py-16 px-6 space-y-3">
            <div className="dot-pattern absolute inset-0 opacity-45" />
            <div className="relative space-y-3">
              <div className="w-14 h-14 rounded-full bg-sage-100 ring-8 ring-sage-50 flex items-center justify-center mx-auto text-sage-700">
                <ReceiptText className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-ink">Belum Ada Transaksi</div>
              <div className="text-xs text-muted-text">
                Belum ada riwayat transaksi pembayaran pada akun Anda.
              </div>
              <Link href="/pricing" className="inline-block pt-2">
                <Button size="sm" variant="outline">
                  Lihat Pilihan Paket
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-sage-50/90 border-b border-sage-200/70 text-sage-700 font-bold uppercase text-[11px] tracking-[0.08em]">
                  <tr>
                    <th className="py-3.5 px-5">Kode Transaksi</th>
                    <th className="py-3.5 px-4">Paket</th>
                    <th className="py-3.5 px-4">Metode Bayar</th>
                    <th className="py-3.5 px-4">Total Tagihan</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Waktu Dibuat</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sage-100">
                  {transactions.map((tx) => {
                    const needsProof = tx.status === "pending_payment" || tx.status === "rejected";
                    return (
                      <tr
                        key={tx.id}
                        className={`hover:bg-sage-50/50 transition-colors ${
                          highlightedId === tx.id ? "bg-sage-50" : ""
                        }`}
                      >
                        <td className="py-3.5 px-5 font-mono font-bold text-ink">{tx.code}</td>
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
                          {needsProof ? (
                            <Button
                              variant="primary"
                              size="xs"
                              onClick={() => openDetail(tx.id)}
                            >
                              <Upload className="w-3 h-3" />
                              <span>Unggah Bukti</span>
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() => openDetail(tx.id)}
                            >
                              Detail &amp; Bukti
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Card View */}
            <div className="lg:hidden divide-y divide-sage-100">
              {transactions.map((tx) => {
                const needsProof = tx.status === "pending_payment" || tx.status === "rejected";
                return (
                  <div
                    key={tx.id}
                    className={`p-4 sm:p-5 space-y-3 transition-colors ${
                      highlightedId === tx.id ? "bg-sage-50" : "bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-mono font-bold text-xs text-ink">
                        #{tx.code}
                      </span>
                      <div>{getStatusBadge(tx.status)}</div>
                    </div>

                    <div className="flex items-baseline justify-between pt-1 gap-3">
                      <div>
                        <div className="font-extrabold text-sm text-ink">
                          Paket {tx.plan_name}
                        </div>
                        <div className="text-[11px] text-muted-text mt-0.5">
                          {tx.payment_method_name}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-base text-sage-700">
                          {formatRupiah(tx.total_amount)}
                        </div>
                        <div className="text-[10px] text-muted-text font-mono mt-0.5">
                          {formatDateWIB(tx.created_at)}
                        </div>
                      </div>
                    </div>

                    <div className="pt-1">
                      {needsProof ? (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => openDetail(tx.id)}
                          className="w-full text-xs"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Unggah Bukti Pembayaran</span>
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDetail(tx.id)}
                          className="w-full text-xs"
                        >
                          Detail Transaksi &amp; Bukti
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Transaction Detail Dialog */}
      <Dialog open={Boolean(selectedTx)} onOpenChange={(open) => !open && setSelectedTx(null)} maxWidth="max-w-xl">
        <DialogContent>
          {selectedTx ? (
            (() => {
              const paymentInfo = getTxPaymentInfo(selectedTx);
              const isBank = selectedTx.payment_method_type === "bank_transfer";
              const canUpload =
                selectedTx.status === "pending_payment" ||
                selectedTx.status === "waiting_verification" ||
                selectedTx.status === "rejected";

              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="text-base font-extrabold flex items-center gap-2">
                      <ReceiptText className="w-4 h-4 text-sage-600" />
                      <span>Detail Transaksi #{selectedTx.code}</span>
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                      Dibuat pada {formatDateWIB(selectedTx.created_at)}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4 py-2">
                    <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200/70 flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-muted-text">Status Pembayaran:</span>
                      <div>{getStatusBadge(selectedTx.status)}</div>
                    </div>

                    {selectedTx.status === "rejected" && selectedTx.rejection_reason ? (
                      <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
                        <div className="font-bold flex items-center gap-1.5 text-rose-900">
                          <AlertCircle className="w-4 h-4" />
                          <span>Alasan Penolakan dari Admin:</span>
                        </div>
                        <p className="leading-relaxed pl-5">{selectedTx.rejection_reason}</p>
                        <p className="text-[11px] text-rose-700 pl-5 pt-1">
                          Anda dapat mengunggah ulang bukti transfer yang benar di bawah ini.
                        </p>
                      </div>
                    ) : null}

                    {uploadSuccess ? (
                      <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{uploadSuccess}</span>
                      </div>
                    ) : null}

                    <div className="p-4 rounded-2xl border border-sage-200/70 space-y-2 text-xs">
                      <div className="font-extrabold text-sm text-ink pb-1.5 border-b border-sage-100">
                        Paket {selectedTx.plan_name} (1 Bulan)
                      </div>
                      <div className="flex justify-between text-muted-text">
                        <span>Harga Paket:</span>
                        <span className="font-semibold text-ink">
                          {formatRupiah(selectedTx.subtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-muted-text">
                        <span>Biaya Layanan ({selectedTx.payment_method_name}):</span>
                        <span className="font-semibold text-ink">
                          {selectedTx.fee_amount === 0 ? "Gratis" : formatRupiah(selectedTx.fee_amount)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-sage-100 flex justify-between items-baseline font-bold">
                        <span className="text-sm text-ink">Total Transfer:</span>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-extrabold text-sage-700">
                            {formatRupiah(selectedTx.total_amount)}
                          </span>
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              handleCopyText("dialog_amount", String(selectedTx.total_amount))
                            }
                            className="h-6 text-[10px] px-2"
                          >
                            {copiedKey === "dialog_amount" ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {selectedTx.status === "pending_payment" ||
                    selectedTx.status === "rejected" ? (
                      <div className="p-4 rounded-2xl bg-sage-50 border border-sage-200/70 text-xs space-y-2.5">
                        <div className="font-bold text-xs text-ink flex items-center gap-1.5">
                          {isBank ? (
                            <CreditCard className="w-3.5 h-3.5 text-sage-700" />
                          ) : (
                            <QrCode className="w-3.5 h-3.5 text-sage-700" />
                          )}
                          <span>Rekening Tujuan Transfer ({selectedTx.payment_method_name}):</span>
                        </div>

                        {isBank ? (
                          <div className="bg-white p-3 rounded-xl border border-sage-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[10px] text-muted-text uppercase font-bold block">
                                {paymentInfo.bankName || "Bank Tujuan"}
                              </span>
                              <span className="font-mono font-bold text-base text-ink block break-all">
                                {paymentInfo.accountNumber || selectedTx.payment_method_details}
                              </span>
                              <span className="text-[11px] text-muted-text block mt-0.5">
                                Atas Nama: <strong className="text-ink">{paymentInfo.accountName || "-"}</strong>
                              </span>
                            </div>

                            {paymentInfo.accountNumber ? (
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() =>
                                  handleCopyText("dialog_account", paymentInfo.accountNumber)
                                }
                                className="shrink-0"
                              >
                                {copiedKey === "dialog_account" ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Tersalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </Button>
                            ) : null}
                          </div>
                        ) : (
                          <div className="bg-white p-3 rounded-xl border border-sage-200/70 flex flex-col items-center justify-center text-center">
                            {paymentInfo.qrisUrl ? (
                              <img
                                src={paymentInfo.qrisUrl}
                                alt="QRIS Barcode"
                                className="w-44 h-44 object-contain rounded-xl mb-2 border border-sage-100"
                              />
                            ) : (
                              <div className="w-32 h-32 bg-sage-100 rounded-xl flex items-center justify-center text-sage-500 mb-2">
                                <QrCode className="w-12 h-12" />
                              </div>
                            )}
                            <span className="font-bold text-xs text-ink">
                              {paymentInfo.accountName || "Taskly Official"}
                            </span>
                            <span className="text-[11px] text-muted-text mt-0.5">
                              Pindai barcode QRIS di atas via aplikasi m-banking atau e-wallet Anda.
                            </span>
                          </div>
                        )}

                        <div className="text-[11px] text-muted-text">
                          Batas waktu pembayaran berlaku hingga:{" "}
                          <strong className="text-ink">{formatDateWIB(selectedTx.expires_at)}</strong>
                        </div>
                      </div>
                    ) : null}

                    {/* Proof Section */}
                    <div className="space-y-3 pt-2">
                      <div className="font-bold text-xs text-ink flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-sage-600" />
                          <span>Bukti Pembayaran</span>
                        </span>
                        {selectedTx.proofs?.length ? (
                          <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                            <FileCheck2 className="w-3.5 h-3.5" />
                            {selectedTx.proofs.length} Bukti Terlampir
                          </span>
                        ) : null}
                      </div>

                      {selectedTx.proofs && selectedTx.proofs.length > 0 ? (
                        <div className="space-y-2">
                          {selectedTx.proofs.map((proof) => (
                            <div
                              key={proof.id}
                              className="p-3 rounded-2xl bg-sage-50/70 border border-sage-200/70 flex items-center justify-between text-xs gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <a
                                  href={proof.file_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="w-12 h-12 rounded-xl bg-sage-100 overflow-hidden shrink-0 border border-sage-200 block hover:opacity-80 transition-opacity"
                                >
                                  <img
                                    src={proof.file_path}
                                    alt="Proof thumbnail"
                                    className="w-full h-full object-cover"
                                  />
                                </a>
                                <div className="min-w-0 flex-1">
                                  <div className="font-bold text-ink truncate">
                                    {proof.file_name}
                                  </div>
                                  <div className="text-[10px] text-muted-text">
                                    {formatDateWIB(proof.created_at)}
                                  </div>
                                  {proof.notes ? (
                                    <div className="text-[11px] text-muted-text italic mt-0.5 truncate">
                                      &quot;{proof.notes}&quot;
                                    </div>
                                  ) : null}
                                </div>
                              </div>

                              <a
                                href={proof.file_path}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-sage-700 font-bold hover:underline flex items-center gap-1 shrink-0"
                              >
                                <span>Lihat</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-text italic">
                          Belum ada bukti pembayaran diunggah.
                        </div>
                      )}

                      {canUpload ? (
                        <div className="p-3.5 rounded-2xl border border-dashed border-sage-300 bg-white space-y-3">
                          <div className="text-xs font-bold text-ink flex flex-wrap items-center justify-between gap-2">
                            <span>
                              {selectedTx.proofs?.length
                                ? "Unggah Bukti Tambahan / Revisi:"
                                : "Unggah Foto Bukti Transfer:"}
                            </span>
                            <span className="text-[10px] text-muted-text font-medium">
                              JPG, PNG, WEBP (Maks. 5 MB)
                            </span>
                          </div>

                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/jpg,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setProofFile(file);
                                setUploadError("");
                              }
                            }}
                            className="hidden"
                          />

                          {previewUrl ? (
                            <div className="p-2.5 rounded-xl bg-sage-50 border border-sage-200 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="w-12 h-12 rounded-xl overflow-hidden border border-sage-200 bg-sage-100 shrink-0">
                                  <img
                                    src={previewUrl}
                                    alt="Preview Bukti"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span className="font-bold text-xs text-ink truncate block">
                                    {proofFile?.name}
                                  </span>
                                  <span className="text-[10px] text-muted-text block">
                                    {proofFile
                                      ? `${(proofFile.size / 1024 / 1024).toFixed(2)} MB`
                                      : ""}
                                  </span>
                                </div>
                              </div>

                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={() => {
                                  setProofFile(null);
                                  if (fileInputRef.current) fileInputRef.current.value = "";
                                }}
                                className="text-muted-text hover:text-rose-600"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <div
                              onClick={() => fileInputRef.current?.click()}
                              className="py-5 px-3 rounded-xl border border-dashed border-sage-300 hover:border-sage-600 bg-sage-50/40 hover:bg-sage-50 transition-all cursor-pointer text-center"
                            >
                              <ImageIcon className="w-6 h-6 text-sage-500 mx-auto mb-1" />
                              <span className="text-xs font-bold text-ink block">
                                Pilih Foto / Tangkapan Layar Struk Transfer
                              </span>
                            </div>
                          )}

                          <input
                            type="text"
                            value={proofNotes}
                            onChange={(e) => setProofNotes(e.target.value)}
                            placeholder="Catatan tambahan (opsional, misal: nama pengirim transfer)"
                            className="w-full text-base sm:text-xs px-3 py-2.5 rounded-xl border border-sage-200 outline-none focus:border-sage-600 focus:ring-2 focus:ring-sage-600/20"
                          />

                          {uploadError ? (
                            <div className="text-xs text-rose-600">{uploadError}</div>
                          ) : null}

                          <Button
                            size="sm"
                            variant="primary"
                            onClick={handleUploadProof}
                            isLoading={uploading}
                            disabled={!proofFile || uploading}
                            className="w-full text-xs"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Kirim Bukti Pembayaran</span>
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-4">
                    {selectedTx.status === "pending_payment" ||
                    selectedTx.status === "waiting_verification" ? (
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={handleCancelTx}
                        isLoading={cancelling}
                        disabled={cancelling}
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        Batalkan Transaksi Ini
                      </Button>
                    ) : (
                      <div />
                    )}

                    <Button size="sm" variant="secondary" onClick={() => setSelectedTx(null)}>
                      Tutup
                    </Button>
                  </DialogFooter>
                </>
              );
            })()
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function UserTransactionsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-muted-text">
          Memuat halaman transaksi...
        </div>
      }
    >
      <UserTransactionsPageContent />
    </Suspense>
  );
}
