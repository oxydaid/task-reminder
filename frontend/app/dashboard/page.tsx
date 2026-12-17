"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ListTodo,
  Plus,
  BookOpen,
  Check,
  Calendar,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { api, subscriptionsApi } from "@/lib/api";
import { DashboardSummary, UserUsage } from "@/types";
import { formatDateWIB, formatTimeRemaining } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function getMeterColor(count: number, limit: number) {
  if (limit <= 0) return "bg-sage-600";
  if (count > limit) return "bg-rose-500";
  if (count === limit) return "bg-amber-500";
  return "bg-sage-600";
}

function getMeterPercent(count: number, limit: number) {
  if (limit <= 0) return 0;
  return Math.min(100, Math.round((count / limit) * 100));
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [summary, setSummary] = useState<DashboardSummary | null>(() => {
    return api.peekCache<DashboardSummary>("/dashboard/summary") || null;
  });
  const [usage, setUsage] = useState<UserUsage | null>(() => {
    return api.peekCache<UserUsage>("/subscriptions/current") || null;
  });
  const [loading, setLoading] = useState(() => {
    return !api.peekCache<DashboardSummary>("/dashboard/summary");
  });

  const fetchDashboardData = useCallback(async () => {
    try {
      const [sumData, useData] = await Promise.allSettled([
        api.getCached<DashboardSummary>("/dashboard/summary", 60 * 1000),
        subscriptionsApi.getCurrent(),
      ]);

      if (sumData.status === "fulfilled") {
        setSummary(sumData.value);
      }
      if (useData.status === "fulfilled") {
        setUsage(useData.value);
      }
    } catch {
      toast.error("Gagal memuat ringkasan dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
      return;
    }
    if (user) {
      fetchDashboardData();
    }
  }, [user, authLoading, router, fetchDashboardData]);

  const handleToggleComplete = async (taskId: string) => {
    try {
      await api.patch(`/tasks/${taskId}/complete`);
      toast.success("Status tugas diperbarui");
      fetchDashboardData();
    } catch {
      toast.error("Gagal mengubah status tugas");
    }
  };

  if (authLoading || (loading && !summary)) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 flex justify-center items-center min-h-[50vh] text-sm text-muted-text">
        Memuat dashboard...
      </div>
    );
  }

  const hasOverdue = (summary?.overdue_tasks || 0) > 0;

  return (
    <div className="mx-auto max-w-6xl px-5 py-8 pb-28 sm:px-8 md:pb-12 lg:py-10">
      {/* Greeting */}
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
            Ringkasan hari ini
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Halo, {user?.name}! 👋
          </h1>
          <p className="mt-2 max-w-lg text-sm leading-6 text-muted-text sm:text-base">
            Berikut ringkasan jadwal deadline dan tugas kuliah aktif Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/courses">
            <Button variant="outline" className="gap-2">
              <BookOpen className="h-4 w-4 text-sage-700" />
              <span>Mata Kuliah</span>
            </Button>
          </Link>
          <Link href="/dashboard/tasks">
            <Button className="gap-2 hover:-translate-y-0.5">
              <Plus className="h-4 w-4" />
              <span>Kelola Tugas</span>
            </Button>
          </Link>
        </div>
      </section>

      {/* Overdue alert banner if any */}
      {hasOverdue ? (
        <section className="mt-6 rounded-3xl border border-rose-200 bg-rose-50/90 p-5 text-rose-900 shadow-card flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-start gap-3 flex-1">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div className="text-xs leading-relaxed">
              <strong className="font-bold block text-sm text-rose-950 mb-0.5">
                Perhatian: Ada {summary?.overdue_tasks} tugas yang melewati deadline!
              </strong>
              Tugas yang terlambat ditandai warna merah. Selesaikan atau perbarui tenggat waktu agar catatan Anda tetap rapi.
            </div>
          </div>
          <Link href="/dashboard/tasks?status=pending" className="shrink-0">
            <Button variant="destructive" size="sm" className="w-full sm:w-auto text-xs">
              Lihat Tugas
            </Button>
          </Link>
        </section>
      ) : null}

      {/* Plan Card with 3 Live Quota Meters */}
      {usage ? (
        <section className="mt-8 overflow-hidden rounded-3xl border border-white bg-white shadow-card">
          <div className="flex flex-col gap-6 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream text-sage-700">
                <Sparkles className="h-6 w-6" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-lg font-extrabold text-ink">
                    Paket {usage.active_plan.name}
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {usage.subscription?.subscription_type === "trial"
                      ? "Trial"
                      : usage.subscription?.status === "active"
                      ? "Aktif"
                      : usage.subscription?.status || "Aktif"}
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-muted-text">
                  {usage.days_remaining > 0
                    ? `Masa aktif tersisa ${usage.days_remaining} hari lagi.`
                    : "Pantau pemakaian kuota paketmu bulan ini."}
                </p>
              </div>
            </div>

            {/* Quota meters */}
            <div className="grid flex-1 gap-4 sm:grid-cols-3 lg:max-w-xl">
              <div>
                <div className="flex items-baseline justify-between text-xs font-semibold">
                  <span className="text-muted-text">Matkul</span>
                  <span>
                    <span className="text-sm font-bold text-ink">{usage.course_count}</span>
                    <span className="text-muted-text">/{usage.course_limit}</span>
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-sage-100">
                  <div
                    className={`h-2 rounded-full transition-all ${getMeterColor(
                      usage.course_count,
                      usage.course_limit
                    )}`}
                    style={{
                      width: `${getMeterPercent(usage.course_count, usage.course_limit)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs font-semibold">
                  <span className="text-muted-text">Tugas</span>
                  <span>
                    <span className="text-sm font-bold text-ink">{usage.task_count}</span>
                    <span className="text-muted-text">/{usage.task_limit}</span>
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-sage-100">
                  <div
                    className={`h-2 rounded-full transition-all ${getMeterColor(
                      usage.task_count,
                      usage.task_limit
                    )}`}
                    style={{
                      width: `${getMeterPercent(usage.task_count, usage.task_limit)}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs font-semibold">
                  <span className="text-muted-text">Notif WA</span>
                  <span>
                    <span className="text-sm font-bold text-ink">{usage.notification_count}</span>
                    <span className="text-muted-text">/{usage.notification_limit}</span>
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-sage-100">
                  <div
                    className={`h-2 rounded-full transition-all ${getMeterColor(
                      usage.notification_count,
                      usage.notification_limit
                    )}`}
                    style={{
                      width: `${getMeterPercent(
                        usage.notification_count,
                        usage.notification_limit
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard/subscription" className="flex-1 sm:flex-none">
                <Button variant="outline" className="w-full sm:w-auto">
                  Detail Kuota
                </Button>
              </Link>
              <Link href="/pricing" className="flex-1 sm:flex-none">
                <Button className="w-full sm:w-auto bg-sage-700 hover:bg-sage-800">
                  Upgrade Paket
                </Button>
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* Stats */}
      <section className="mt-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <article className="rounded-3xl border border-white bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-muted-text">Tugas Aktif</p>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
              <ListTodo className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 sm:mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight text-ink">
            {summary?.active_tasks || 0}
          </p>
          <p className="mt-1 text-xs text-muted-text">Perlu diselesaikan</p>
        </article>

        <article className="rounded-3xl border border-white bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-muted-text">Mendekati Deadline</p>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 sm:mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight text-amber-600">
            {summary?.nearing_tasks || 0}
          </p>
          <p className="mt-1 text-xs text-muted-text">Dalam 48 jam ke depan</p>
        </article>

        <article className="rounded-3xl border border-white bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-muted-text">Terlambat</p>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <AlertTriangle className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 sm:mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight text-rose-500">
            {summary?.overdue_tasks || 0}
          </p>
          <p className="mt-1 text-xs text-muted-text">Melewati batas waktu</p>
        </article>

        <article className="rounded-3xl border border-white bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-muted-text">Telah Selesai</p>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 sm:mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight text-emerald-600">
            {summary?.completed_tasks || 0}
          </p>
          <p className="mt-1 text-xs text-muted-text">Tugas terselesaikan</p>
        </article>
      </section>

      {/* Upcoming tasks */}
      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-ink">Tugas Terdekat</h2>
            <p className="mt-1 text-sm text-muted-text">
              Daftar tugas yang deadline-nya paling dekat
            </p>
          </div>
          <Link
            href="/dashboard/tasks"
            className="shrink-0 text-sm font-bold text-sage-700 transition hover:text-sage-800"
          >
            Lihat semua →
          </Link>
        </div>

        {!summary?.upcoming_tasks || summary.upcoming_tasks.length === 0 ? (
          <div className="relative mt-5 overflow-hidden rounded-3xl border border-white bg-white shadow-card">
            <div className="dot-pattern absolute inset-0 opacity-50" />
            <div className="relative flex flex-col items-center px-6 py-16 text-center sm:py-20">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sage-100 text-sage-700 ring-8 ring-sage-50">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h3 className="mt-6 text-lg font-extrabold text-ink">
                Tidak Ada Tugas Pending
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-text">
                Semua tugas telah diselesaikan atau Anda belum menambahkan tugas baru.
              </p>
              <Link
                href="/dashboard/tasks"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-sage-600 px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-sage-700"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Tugas Sekarang</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {summary.upcoming_tasks.map((task) => {
              const remaining = formatTimeRemaining(task.deadline_at);
              return (
                <div
                  key={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 bg-white rounded-3xl border border-sage-200/60 shadow-card transition-all hover:border-sage-300"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task.id)}
                      title="Tandai selesai"
                      className="mt-0.5 w-6 h-6 rounded-lg border-2 border-sage-300 flex items-center justify-center text-transparent hover:text-sage-600 hover:border-sage-600 hover:bg-sage-50 transition-colors shrink-0 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-sm sm:text-base text-ink break-words">
                        {task.title}
                      </h3>

                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        {task.course_name ? (
                          <span
                            className="px-2.5 py-0.5 text-[11px] font-bold rounded-full text-white shrink-0"
                            style={{ backgroundColor: task.course_color || "#7C8B7D" }}
                          >
                            {task.course_name}
                          </span>
                        ) : null}
                        {task.is_overdue ? (
                          <Badge variant="error" className="text-[11px]">
                            Terlambat
                          </Badge>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-text flex-wrap">
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                          <Calendar className="w-3.5 h-3.5 text-sage-500" />
                          {formatDateWIB(task.deadline_at)}
                        </span>
                        <span
                          className={`font-bold whitespace-nowrap flex items-center gap-1 ${
                            remaining.isPast ? "text-rose-600" : "text-amber-600"
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {remaining.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end sm:ml-4 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleComplete(task.id)}
                      className="w-full sm:w-auto text-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Tandai Selesai</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
