"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Sparkles,
  Search,
  RefreshCw,
  Gift,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { adminSubscriptionsApi, api } from "@/lib/api";
import { Plan, User } from "@/types";
import { formatDateOnly, formatDateWIB, formatRupiah } from "@/lib/utils";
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
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface SubItem {
  id: string;
  user_id: string;
  user_name: string;
  whatsapp_number: string;
  plan_id: string;
  plan_name: string;
  plan_slug: string;
  plan_price: number;
  status: string;
  subscription_type: string;
  started_at: string;
  expires_at?: string | null;
  activated_at: string;
  created_at: string;
}

export default function AdminSubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<SubItem[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");

  const [modalMode, setModalMode] = useState<"trial" | "activate" | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [duration, setDuration] = useState<number>(7);
  const [reason, setReason] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [cancelSubItem, setCancelSubItem] = useState<SubItem | null>(null);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [cancelling, setCancelling] = useState<boolean>(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [subsRes, plansRes, usersRes] = await Promise.all([
        adminSubscriptionsApi.list({
          status: statusFilter === "all" ? undefined : statusFilter,
        }),
        api.get<Plan[]>("/admin/plans"),
        api.get<User[]>("/admin/users"),
      ]);
      setSubscriptions(subsRes || []);
      setPlans(plansRes || []);
      setUsers(usersRes || []);
    } catch {
      toast.error("Gagal memuat data langganan");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const filteredSubscriptions = useMemo(() => {
    if (!search.trim()) return subscriptions;
    const q = search.toLowerCase();
    return subscriptions.filter(
      (s) =>
        s.user_name.toLowerCase().includes(q) ||
        s.whatsapp_number.includes(q) ||
        s.plan_name.toLowerCase().includes(q)
    );
  }, [subscriptions, search]);

  const openGrantTrial = (userId?: string) => {
    setModalMode("trial");
    setSelectedUserId(userId || (users.length > 0 ? users[0].id : ""));
    const paidPlans = plans.filter((p) => p.price > 0);
    setSelectedPlanId(paidPlans.length > 0 ? paidPlans[0].id : plans[0]?.id || "");
    setDuration(7);
    setReason("");
  };

  const openManualActivate = (userId?: string) => {
    setModalMode("activate");
    setSelectedUserId(userId || (users.length > 0 ? users[0].id : ""));
    const paidPlans = plans.filter((p) => p.price > 0);
    setSelectedPlanId(paidPlans.length > 0 ? paidPlans[0].id : plans[0]?.id || "");
    setDuration(1);
    setReason("");
  };

  const handleSubmitModal = async () => {
    if (!selectedUserId || !selectedPlanId) {
      toast.error("Pilih pengguna dan paket terlebih dahulu");
      return;
    }

    setSubmitting(true);
    try {
      if (modalMode === "trial") {
        await adminSubscriptionsApi.grantTrial(selectedUserId, {
          plan_id: selectedPlanId,
          duration_days: Number(duration),
          reason,
        });
        toast.success("Masa trial berhasil diberikan ke pengguna");
      } else {
        await adminSubscriptionsApi.activate(selectedUserId, {
          plan_id: selectedPlanId,
          duration_months: Number(duration),
          reason,
        });
        toast.success("Paket berhasil diaktifkan secara manual");
      }
      setModalMode(null);
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses aksi langganan");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelSubItem) return;
    setCancelling(true);
    try {
      await adminSubscriptionsApi.cancel(cancelSubItem.user_id, {
        reason: cancelReason || "Dibatalkan manual oleh admin",
      });
      toast.success("Langganan berhasil dibatalkan dan dikembalikan ke Free");
      setCancelSubItem(null);
      setCancelReason("");
      await loadData();
    } catch (err: any) {
      toast.error(err.message || "Gagal membatalkan langganan");
    } finally {
      setCancelling(false);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "active") {
      return (
        <Badge variant="success" className="text-[10px]">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Aktif
        </Badge>
      );
    }
    if (status === "trialing") {
      return (
        <Badge variant="warning" className="text-[10px]">
          <Clock className="w-3 h-3 mr-1" />
          Trial
        </Badge>
      );
    }
    if (status === "cancelled") {
      return (
        <Badge variant="secondary" className="text-[10px]">
          Dibatalkan
        </Badge>
      );
    }
    if (status === "expired") {
      return (
        <Badge variant="destructive" className="text-[10px]">
          Kedaluwarsa
        </Badge>
      );
    }
    return <Badge variant="secondary">{status}</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            Administrator
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Kelola Langganan Pengguna
          </h1>
          <p className="text-xs sm:text-sm text-muted-text mt-1">
            Pantau status paket aktif pengguna, berikan masa uji coba (trial), atau aktivasi manual.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => openGrantTrial()} className="text-xs">
            <Gift className="w-3.5 h-3.5 text-sage-700" />
            <span>Beri Trial</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => openManualActivate()} className="text-xs">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Aktivasi Manual</span>
          </Button>
          <Button variant="outline" size="sm" onClick={loadData} className="text-xs" aria-label="Segarkan">
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-sage-200/70 shadow-card">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {[
            { id: "all", label: "Semua" },
            { id: "active", label: "Aktif" },
            { id: "trialing", label: "Trial" },
            { id: "cancelled", label: "Dibatalkan" },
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

        <div className="relative md:w-64 shrink-0">
          <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari user / nomor WA..."
            className="w-full text-base sm:text-xs pl-9 pr-3 py-2 rounded-xl border border-sage-200 outline-none focus:border-sage-600 focus:ring-2 focus:ring-sage-600/20"
          />
        </div>
      </div>

      {/* Subscriptions List */}
      <Card noPadding className="overflow-hidden">
        {loading ? (
          <div className="text-center py-16 text-xs text-muted-text">
            Memuat data langganan...
          </div>
        ) : !filteredSubscriptions.length ? (
          <div className="text-center py-16 text-xs text-muted-text">
            Tidak ada data langganan yang cocok.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-sage-50/90 border-b border-sage-200/70 text-sage-700 font-bold uppercase text-[11px] tracking-[0.08em]">
                  <tr>
                    <th className="py-3.5 px-5">Pengguna</th>
                    <th className="py-3.5 px-4">Paket</th>
                    <th className="py-3.5 px-4">Tipe</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Masa Aktif</th>
                    <th className="py-3.5 px-4">Tanggal Mulai</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sage-100">
                  {filteredSubscriptions.map((sub) => {
                    const isRunning = sub.status === "active" || sub.status === "trialing";
                    return (
                      <tr key={sub.id} className="hover:bg-sage-50/50 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="font-bold text-ink">{sub.user_name}</div>
                          <div className="text-[11px] text-muted-text font-mono">
                            +{sub.whatsapp_number}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-ink">Paket {sub.plan_name}</div>
                          <div className="text-[11px] text-muted-text">
                            {sub.plan_price === 0 ? "Gratis" : formatRupiah(sub.plan_price)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 capitalize text-muted-text">
                          {sub.subscription_type}
                        </td>
                        <td className="py-3.5 px-4">{getStatusBadge(sub.status)}</td>
                        <td className="py-3.5 px-4 text-muted-text">
                          {sub.expires_at ? (
                            <span>Hingga {formatDateOnly(sub.expires_at)}</span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">Permanen (Free)</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-muted-text font-mono">
                          {formatDateWIB(sub.started_at)}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          {isRunning && sub.plan_price > 0 ? (
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => setCancelSubItem(sub)}
                              className="text-rose-600 hover:bg-rose-50 text-[11px]"
                            >
                              Cabut Paket
                            </Button>
                          ) : (
                            <span className="text-[11px] text-muted-text">-</span>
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
              {filteredSubscriptions.map((sub) => {
                const isRunning = sub.status === "active" || sub.status === "trialing";
                return (
                  <div key={sub.id} className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-ink truncate">{sub.user_name}</div>
                        <div className="text-[11px] text-muted-text font-mono">
                          +{sub.whatsapp_number}
                        </div>
                      </div>
                      {getStatusBadge(sub.status)}
                    </div>

                    <div className="flex items-center justify-between text-xs bg-sage-50/70 p-3 rounded-2xl border border-sage-100">
                      <div>
                        <span className="font-bold text-ink">Paket {sub.plan_name}</span>
                        <span className="text-muted-text capitalize block text-[11px]">
                          {sub.subscription_type} •{" "}
                          {sub.plan_price === 0 ? "Gratis" : formatRupiah(sub.plan_price)}
                        </span>
                      </div>
                      <div className="text-right text-[11px]">
                        <div className="font-semibold text-ink">
                          {sub.expires_at ? `Hingga ${formatDateOnly(sub.expires_at)}` : "Permanen"}
                        </div>
                        <div className="text-muted-text font-mono text-[10px]">
                          {formatDateWIB(sub.started_at)}
                        </div>
                      </div>
                    </div>

                    {isRunning && sub.plan_price > 0 ? (
                      <div className="flex justify-end">
                        <Button
                          variant="destructive-soft"
                          size="xs"
                          onClick={() => setCancelSubItem(sub)}
                        >
                          Cabut Paket
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>

      {/* Modal: Grant Trial or Manual Activation */}
      <Dialog open={Boolean(modalMode)} onOpenChange={(open) => !open && setModalMode(null)} maxWidth="max-w-md">
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-base font-extrabold flex items-center gap-2">
              {modalMode === "trial" ? (
                <>
                  <Gift className="w-4 h-4 text-sage-700" />
                  <span>Beri Masa Uji Coba (Trial)</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-sage-600" />
                  <span>Aktivasi Paket Manual</span>
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {modalMode === "trial"
                ? "Pengguna akan menerima notifikasi WhatsApp otomatis saat trial aktif."
                : "Aktifkan paket berbayar untuk pengguna tanpa melalui proses transfer manual."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-ink">Pilih Pengguna:</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-sage-200 outline-none focus:border-sage-600 bg-white text-base sm:text-xs"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.whatsapp_number})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-ink">Pilih Paket:</label>
              <select
                value={selectedPlanId}
                onChange={(e) => setSelectedPlanId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-sage-200 outline-none focus:border-sage-600 bg-white text-base sm:text-xs"
              >
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} - {formatRupiah(p.price)} ({p.course_limit} Matkul, {p.task_limit} Tugas)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-ink">
                {modalMode === "trial" ? "Durasi Trial (Hari):" : "Durasi Langganan (Bulan):"}
              </label>
              <input
                type="number"
                min="1"
                max={modalMode === "trial" ? "90" : "36"}
                value={duration}
                onChange={(e) => setDuration(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2.5 rounded-xl border border-sage-200 outline-none focus:border-sage-600 bg-white text-base sm:text-xs"
              />
              <span className="text-[10px] text-muted-text block">
                {modalMode === "trial"
                  ? "Rekomendasi trial: 7 hari atau 14 hari."
                  : "Misal: 1 bulan, 3 bulan, atau 12 bulan (1 tahun)."}
              </span>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-ink">Alasan / Catatan Admin:</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Misal: Promo pendaftaran awal semester / kompensasi"
                className="w-full px-3 py-2.5 rounded-xl border border-sage-200 outline-none focus:border-sage-600 bg-white text-base sm:text-xs"
              />
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2.5 pt-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModalMode(null)}
              disabled={submitting}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmitModal}
              isLoading={submitting}
            >
              {modalMode === "trial" ? "Beri Trial Sekarang" : "Aktifkan Paket"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Cancel Subscription */}
      <ConfirmDialog
        open={Boolean(cancelSubItem)}
        onOpenChange={(open) => !open && setCancelSubItem(null)}
        title="Cabut Paket Langganan?"
        description={
          <>
            Apakah Anda yakin ingin mencabut paket{" "}
            <strong className="text-ink">{cancelSubItem?.plan_name}</strong> untuk pengguna{" "}
            <strong className="text-ink">{cancelSubItem?.user_name}</strong>? Akun pengguna akan otomatis dikembalikan ke paket Free.
          </>
        }
        confirmText="Konfirmasi Cabut"
        cancelText="Batal"
        variant="destructive"
        onConfirm={handleConfirmCancel}
        isLoading={cancelling}
      >
        <div className="py-1 text-xs space-y-1.5">
          <label className="font-bold text-ink">Alasan Pencabutan (Opsional):</label>
          <input
            type="text"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Misal: Permintaan pembatalan / salah transfer"
            className="w-full px-3 py-2 rounded-xl border border-sage-200 outline-none focus:border-rose-500 text-base sm:text-xs"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
