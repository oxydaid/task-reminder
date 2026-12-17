"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  MessageSquare,
  QrCode,
  Save,
  RefreshCw,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { adminSettingsApi, api } from "@/lib/api";
import { AdminNotificationSettings, WhatsAppStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function AdminSettingsPage() {
  const [, setSettings] = useState<AdminNotificationSettings | null>(null);
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [receiveTx, setReceiveTx] = useState<boolean>(true);
  const [receiveProof, setReceiveProof] = useState<boolean>(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [notifData, waData] = await Promise.allSettled([
        adminSettingsApi.getNotifications(),
        api.get<WhatsAppStatus>("/admin/whatsapp/status"),
      ]);

      if (notifData.status === "fulfilled" && notifData.value) {
        setSettings(notifData.value);
        setReceiveTx(notifData.value.receive_transaction_notification);
        setReceiveProof(notifData.value.receive_payment_proof_notification);
      }
      if (waData.status === "fulfilled" && waData.value) {
        setWaStatus(waData.value);
      }
    } catch {
      toast.error("Gagal memuat pengaturan notifikasi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSettingsApi.updateNotifications({
        receive_transaction_notification: receiveTx,
        receive_payment_proof_notification: receiveProof,
      });
      toast.success("Pengaturan notifikasi admin berhasil disimpan");
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
            Administrator
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
            Setelan Notifikasi Admin
          </h1>
          <p className="text-xs sm:text-sm text-muted-text mt-1">
            Atur notifikasi instan yang dikirimkan ke nomor WhatsApp admin saat ada transaksi atau bukti transfer baru.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadData}
          className="self-start sm:self-auto text-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Segarkan</span>
        </Button>
      </div>

      <Card className="border-sage-200/80 bg-gradient-to-br from-white via-sage-50/40 to-cream/70">
        <CardContent className="p-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-sage-600 text-white flex items-center justify-center shrink-0 shadow-card">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-sm text-ink">Gateway WhatsApp</span>
                <Badge
                  variant={waStatus?.is_logged_in ? "success" : "destructive"}
                  className="text-[10px]"
                >
                  {waStatus?.is_logged_in ? "Terhubung" : "Belum Terhubung"}
                </Badge>
              </div>
              <p className="text-xs text-muted-text mt-0.5">
                {waStatus?.is_logged_in
                  ? `Nomor bot aktif: ${waStatus.phone_number || "terhubung"}`
                  : "Perangkat bot belum login di GOWA. Pengingat & outbox tidak dapat dikirim."}
              </p>
            </div>
          </div>

          <Link href="/admin/whatsapp" className="shrink-0">
            <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs bg-white">
              <QrCode className="w-3.5 h-3.5 text-sage-700" />
              <span>Kelola Perangkat WA</span>
            </Button>
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-extrabold flex items-center gap-2">
            <Bell className="w-4 h-4 text-sage-600" />
            <span>Pilihan Notifikasi Transaksi</span>
          </CardTitle>
          <CardDescription>
            Notifikasi akan dikirimkan langsung ke nomor WhatsApp akun admin Anda saat kejadian berlangsung.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-xs text-muted-text">
              Memuat preferensi notifikasi...
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <label
                htmlFor="receiveTxToggle"
                className="p-4 rounded-2xl border border-sage-200 bg-white hover:border-sage-300 transition-colors flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <span className="font-bold text-xs sm:text-sm text-ink block">
                    Notifikasi Transaksi Baru Dibuat
                  </span>
                  <p className="text-xs text-muted-text leading-relaxed">
                    Kirim pesan WhatsApp ke admin saat ada pengguna yang melakukan checkout pembelian paket baru.
                  </p>
                </div>
                <input
                  id="receiveTxToggle"
                  type="checkbox"
                  checked={receiveTx}
                  onChange={(e) => setReceiveTx(e.target.checked)}
                  className="w-5 h-5 mt-0.5 rounded accent-sage-600 cursor-pointer shrink-0"
                />
              </label>

              <label
                htmlFor="receiveProofToggle"
                className="p-4 rounded-2xl border border-sage-200 bg-white hover:border-sage-300 transition-colors flex items-start justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-1">
                  <span className="font-bold text-xs sm:text-sm text-ink block">
                    Notifikasi Unggahan Bukti Pembayaran
                  </span>
                  <p className="text-xs text-muted-text leading-relaxed">
                    Kirim pesan WhatsApp instan saat pengguna mengunggah foto bukti transfer agar Anda dapat segera memverifikasi transaksi.
                  </p>
                </div>
                <input
                  id="receiveProofToggle"
                  type="checkbox"
                  checked={receiveProof}
                  onChange={(e) => setReceiveProof(e.target.checked)}
                  className="w-5 h-5 mt-0.5 rounded accent-sage-600 cursor-pointer shrink-0"
                />
              </label>

              <div className="p-3.5 rounded-2xl bg-sage-50 border border-sage-200/70 text-xs text-muted-text flex items-start gap-2.5">
                <Info className="w-4 h-4 text-sage-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Sistem menggunakan antrean <strong className="text-ink">Persistent Outbox (SQLite)</strong> yang otomatis mengirimkan pesan dengan proteksi idempotency dan retry otomatis hingga 3 kali.
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={saving}
                  className="text-xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Pengaturan</span>
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
