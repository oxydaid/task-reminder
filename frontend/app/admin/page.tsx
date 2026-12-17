"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Users, Layers, QrCode, ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { AdminUserItem, Plan, WhatsAppStatus } from "@/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminOverviewPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const [u, p, w] = await Promise.all([
        api.get<AdminUserItem[]>("/admin/users"),
        api.get<Plan[]>("/admin/plans"),
        api.get<WhatsAppStatus>("/admin/whatsapp/status"),
      ]);
      setUsers(u);
      setPlans(p);
      setWaStatus(w);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div className="py-12 flex justify-center text-sm text-muted-text">
        Memuat data administrasi...
      </div>
    );
  }

  const activePlansCount = plans.filter((p) => p.is_active).length;
  const isWaConnected = waStatus?.is_logged_in;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">
          Administrator
        </p>
        <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
          Dashboard Administrator
        </h1>
        <p className="text-xs sm:text-sm text-muted-text mt-1">
          Pantau kesehatan gateway WhatsApp, statistik pengguna, dan konfigurasi paket aplikasi.
        </p>
      </div>

      {/* Top 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex items-center justify-between pb-3">
            <span className="text-xs sm:text-sm font-semibold text-muted-text">Total Pengguna</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div className="text-3xl font-extrabold text-ink">{users.length}</div>
          <span className="text-xs text-muted-text mt-1 block">
            {users.filter((u) => u.is_active).length} akun aktif
          </span>
        </Card>

        <Card>
          <div className="flex items-center justify-between pb-3">
            <span className="text-xs sm:text-sm font-semibold text-muted-text">Paket Layanan</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Layers className="w-5 h-5" />
            </span>
          </div>
          <div className="text-3xl font-extrabold text-ink">{plans.length}</div>
          <span className="text-xs text-muted-text mt-1 block">
            {activePlansCount} paket aktif ditampilkan
          </span>
        </Card>

        <Card>
          <div className="flex items-center justify-between pb-3">
            <span className="text-xs sm:text-sm font-semibold text-muted-text">Bot WhatsApp</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cream text-sage-700">
              <QrCode className="w-5 h-5" />
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            {isWaConnected ? (
              <Badge variant="success" className="text-xs py-1">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Terhubung (Online)
              </Badge>
            ) : (
              <Badge variant="error" className="text-xs py-1">
                <XCircle className="w-3.5 h-3.5 mr-1" />
                Belum Terhubung
              </Badge>
            )}
          </div>
          <span className="text-xs text-muted-text mt-2 block truncate">
            {waStatus?.phone_number ? `Nomor: +${waStatus.phone_number}` : "Belum login di GOWA"}
          </span>
        </Card>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-sage-200/70 shadow-card card-hover flex flex-col justify-between">
          <div>
            <div className="w-11 h-11 rounded-2xl bg-sage-100 flex items-center justify-center text-sage-700 mb-4">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-ink">Kelola Pengguna</h3>
            <p className="text-xs text-muted-text mt-1.5 leading-relaxed">
              Cari mahasiswa berdasarkan nama atau nomor WA, tambah user manual, atur role admin, atau nonaktifkan akun.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-sage-100">
            <Link
              href="/admin/users"
              className="text-xs font-bold text-sage-700 hover:text-sage-800 hover:underline flex items-center gap-1"
            >
              <span>Buka Manajemen User</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-sage-200/70 shadow-card card-hover flex flex-col justify-between">
          <div>
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-4">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-ink">Kelola Paket</h3>
            <p className="text-xs text-muted-text mt-1.5 leading-relaxed">
              Konfigurasi paket Free, Basic, Sibuk, SuperSibuk. Ubah harga bulanan, kuota mata kuliah &amp; batas tugas.
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-sage-100">
            <Link
              href="/admin/plans"
              className="text-xs font-bold text-sage-700 hover:text-sage-800 hover:underline flex items-center gap-1"
            >
              <span>Buka Manajemen Paket</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-sage-200/70 shadow-card card-hover flex flex-col justify-between">
          <div>
            <div className="w-11 h-11 rounded-2xl bg-cream flex items-center justify-center text-sage-700 mb-4">
              <QrCode className="w-5 h-5" />
            </div>
            <h3 className="font-extrabold text-base text-ink">WhatsApp Gateway</h3>
            <p className="text-xs text-muted-text mt-1.5 leading-relaxed">
              Lihat status gateway dan atur Device ID (opsional).
            </p>
          </div>
          <div className="mt-5 pt-4 border-t border-sage-100">
            <Link
              href="/admin/whatsapp"
              className="text-xs font-bold text-sage-700 hover:text-sage-800 hover:underline flex items-center gap-1"
            >
              <span>Kelola Koneksi WhatsApp</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
