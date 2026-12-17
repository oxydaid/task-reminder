"use client";

import { useEffect, useState, useCallback } from "react";
import { Smartphone, RefreshCw, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { WhatsAppStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

export default function AdminWhatsAppPage() {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [deviceId, setDeviceId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadStatus = useCallback(async () => {
    try {
      const data = await api.get<WhatsAppStatus>("/admin/whatsapp/status");
      setStatus(data);
      setDeviceId(data.saved_device_id);
    } catch {
      toast.error("Gagal memeriksa status koneksi WhatsApp");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const data = await api.put<WhatsAppStatus>("/admin/whatsapp/device", { device_id: deviceId });
      setStatus(data);
      setDeviceId(data.saved_device_id);
      toast.success("Device ID disimpan.");
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan Device ID");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-12 flex justify-center text-sm text-muted-text">
        Memeriksa gateway WhatsApp...
      </div>
    );
  }

  const isConnected = status?.is_logged_in;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
          Administrator
        </p>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          WhatsApp Gateway
        </h1>
        <p className="text-xs sm:text-sm text-muted-text mt-1">
          Koneksi akun WhatsApp pengirim (GOWA) untuk seluruh notifikasi pengingat otomatis.
        </p>
      </div>

      {/* Status banner */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                isConnected
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
              }`}
            >
              <Smartphone className="w-6 h-6" />
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-base text-ink">Status Gateway:</span>
                {isConnected ? (
                  <Badge variant="success" className="text-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                    Terhubung (Online)
                  </Badge>
                ) : (
                  <Badge variant="error" className="text-xs">
                    <XCircle className="w-3.5 h-3.5 mr-1" />
                    Terputus / Belum Login
                  </Badge>
                )}
              </div>

              <div className="text-xs text-muted-text mt-1">
                {isConnected ? (
                  <span>
                    Nomor WhatsApp Pengirim:{" "}
                    <strong className="text-ink">+{status?.phone_number}</strong>
                  </span>
                ) : (
                  <span>Login perangkat dilakukan di dashboard GOWA.</span>
                )}
              </div>
            </div>
          </div>

          <Button variant="secondary" size="sm" onClick={() => loadStatus()}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-extrabold text-base text-ink">Konfigurasi GOWA</h3>
        <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            ["Alamat server", status?.gateway_url || "Belum diisi (GOWA_URL)"],
            ["Perangkat dipakai", status?.device_id || "-"],
            ["Username", status?.username || "Belum diisi (GOWA_USERNAME)"],
            ["Password", status?.password_set ? "Sudah diisi" : "Belum diisi (GOWA_PASSWORD)"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-text">{label}</dt>
              <dd className="mt-0.5 font-semibold text-ink break-all">{value}</dd>
            </div>
          ))}
        </dl>
        {status?.last_error ? (
          <p role="alert" className="mt-4 p-3 rounded-2xl bg-rose-50 text-xs text-rose-700 break-all">
            {status.last_error}
          </p>
        ) : null}

        <form onSubmit={handleSave} className="mt-5 space-y-2">
          <label htmlFor="device-id" className="block text-xs font-semibold text-ink">
            Device ID (opsional)
          </label>
          <div className="flex gap-2">
            <Input
              id="device-id"
              value={deviceId}
              maxLength={100}
              onChange={(e) => setDeviceId(e.target.value)}
              placeholder="Kosongkan jika GOWA hanya punya 1 perangkat"
            />
            <Button type="submit" size="sm" isLoading={saving}>
              Simpan
            </Button>
          </div>
          <p className="text-[11px] text-muted-text">Wajib diisi hanya jika GOWA punya lebih dari 1 perangkat.</p>
        </form>

        <p className="mt-4 text-[11px] text-muted-text">
          Alamat, username, dan password diatur lewat file <code>.env</code> server. Restart aplikasi setelah mengubahnya.
          {status?.gateway_url ? (
            <>
              {" "}
              <a href={status.gateway_url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                Buka dashboard GOWA
              </a>
            </>
          ) : null}
        </p>
      </Card>
    </div>
  );
}
