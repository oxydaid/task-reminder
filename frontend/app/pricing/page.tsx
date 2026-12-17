"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck, HelpCircle, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";
import { Plan } from "@/types";
import { formatRupiah } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";

const FALLBACK_PLANS: Plan[] = [
  {
    id: "1",
    name: "Free",
    slug: "free",
    description: "Paket gratis untuk mulai membangun kebiasaan mencatat tugas.",
    price: 0,
    billing_period: "monthly",
    course_limit: 2,
    task_limit: 4,
    notification_limit: 3,
    is_active: true,
    sort_order: 1,
    created_at: "",
    updated_at: "",
  },
  {
    id: "2",
    name: "Basic",
    slug: "basic",
    description: "Paket hemat untuk aktivitas kuliah yang lebih padat.",
    price: 5000,
    billing_period: "monthly",
    course_limit: 4,
    task_limit: 6,
    notification_limit: 5,
    is_active: true,
    sort_order: 2,
    created_at: "",
    updated_at: "",
  },
  {
    id: "3",
    name: "Sibuk",
    slug: "sibuk",
    description: "Paket pas untuk mahasiswa dengan banyak mata kuliah.",
    price: 10000,
    billing_period: "monthly",
    course_limit: 6,
    task_limit: 10,
    notification_limit: 7,
    is_active: true,
    sort_order: 3,
    created_at: "",
    updated_at: "",
  },
  {
    id: "4",
    name: "SuperSibuk",
    slug: "supersibuk",
    description: "Paket maksimal untuk mahasiswa aktif & organisasi.",
    price: 15000,
    billing_period: "monthly",
    course_limit: 15,
    task_limit: 30,
    notification_limit: 10,
    is_active: true,
    sort_order: 4,
    created_at: "",
    updated_at: "",
  },
];

export default function PricingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[]>(() => {
    return api.peekCache<Plan[]>("/plans") || [];
  });
  const [loading, setLoading] = useState<boolean>(() => {
    return !api.peekCache<Plan[]>("/plans");
  });

  useEffect(() => {
    async function loadPlans() {
      try {
        const data = await api.getCached<Plan[]>("/plans", 5 * 60 * 1000);
        if (data && data.length > 0) {
          setPlans(data);
        } else if (!plans.length) {
          setPlans(FALLBACK_PLANS);
        }
      } catch {
        if (!plans.length) {
          setPlans(FALLBACK_PLANS);
        }
      } finally {
        setLoading(false);
      }
    }
    loadPlans();
  }, [plans.length]);

  const handleSelectPlan = (plan: Plan) => {
    if (plan.price === 0) {
      router.push(user ? "/dashboard" : "/register");
    } else if (user) {
      router.push(`/checkout?plan=${plan.id}`);
    } else {
      router.push(`/login?redirect=/checkout?plan=${plan.id}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cloud">
      {/* Header banner */}
      <section className="relative overflow-hidden bg-cream border-b border-sage-200/60 py-14 sm:py-20">
        <div className="absolute inset-0 dot-pattern opacity-40" />
        <div className="hero-glow absolute inset-0" />
        <div className="relative max-w-3xl mx-auto px-5 text-center">
          <Badge variant="outline" className="mb-4 bg-white/80 text-sage-700 border-sage-300/70 px-3.5 py-1.5">
            Pilihan Paket Transparan
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-ink tracking-tight">
            Harga Terjangkau untuk Mahasiswa
          </h1>
          <p className="mt-4 text-sm sm:text-base text-muted-text max-w-2xl mx-auto leading-relaxed">
            Pilih paket yang sesuai dengan jumlah mata kuliah dan intensitas tugas Anda di tiap semester. Bayar mudah via Transfer Bank &amp; QRIS.
          </p>
        </div>
      </section>

      <div className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full">
        {loading ? (
          <div className="flex justify-center items-center py-24 text-sm text-muted-text">
            Memuat daftar paket...
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              plans.length === 3 ? "lg:grid-cols-3 max-w-5xl mx-auto" : "xl:grid-cols-4"
            } gap-5`}
          >
            {plans.map((p) => {
              const isFree = p.price === 0;
              const isPopular = p.slug === "sibuk" || p.slug === "basic";

              return (
                <article
                  key={p.id}
                  className={`relative flex flex-col justify-between bg-white rounded-3xl p-7 transition-all ${
                    isPopular
                      ? "border-2 border-sage-600 shadow-soft"
                      : "border border-sage-200 shadow-card hover:-translate-y-0.5"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm font-bold ${
                          isPopular ? "text-sage-700" : "text-muted-text"
                        }`}
                      >
                        {p.name}
                      </span>
                      {isPopular ? (
                        <span className="rounded-full bg-sage-100 px-3 py-1 text-[11px] font-bold text-sage-700">
                          Pilihan populer
                        </span>
                      ) : isFree ? (
                        <Badge variant="success">Gratis</Badge>
                      ) : null}
                    </div>

                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-ink">
                        {formatRupiah(p.price)}
                      </span>
                      {!isFree ? (
                        <span className="text-xs font-semibold text-muted-text">/bulan</span>
                      ) : null}
                    </div>

                    <p className="text-xs text-muted-text mt-2 min-h-[36px] leading-relaxed">
                      {p.description}
                    </p>

                    <div className="my-5 h-px bg-sage-100" />

                    <ul className="space-y-3 text-xs text-ink">
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-sage-600 shrink-0" />
                        <span>
                          Hingga <strong>{p.course_limit}</strong> Mata Kuliah
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-sage-600 shrink-0" />
                        <span>
                          Hingga <strong>{p.task_limit}</strong> Tugas Aktif
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-sage-600 shrink-0" />
                        <span>
                          Hingga <strong>{p.notification_limit || 3}</strong> Pengingat WhatsApp
                        </span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-sage-600 shrink-0" />
                        <span>Notifikasi Tenggat H-2, H-1 &amp; Hari H</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-sage-600 shrink-0" />
                        <span>Tersimpan Aman Tanpa Hapus Data</span>
                      </li>
                    </ul>
                  </div>

                  <div className="mt-8">
                    {isFree ? (
                      <Button
                        variant="secondary"
                        className="w-full"
                        onClick={() => handleSelectPlan(p)}
                      >
                        {user ? "Buka Dashboard" : "Mulai Gratis"}
                      </Button>
                    ) : (
                      <Button
                        variant={isPopular ? "primary" : "outline"}
                        className="w-full"
                        onClick={() => handleSelectPlan(p)}
                      >
                        <span>Pilih {p.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* FAQ & Manual Payment Notice */}
        <div className="mt-14 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <div className="p-6 rounded-3xl bg-white border border-sage-200/70 shadow-card">
            <div className="flex items-center gap-2.5 mb-2.5 font-bold text-sm text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span>Metode Pembayaran Manual</span>
            </div>
            <p className="text-xs text-muted-text leading-relaxed">
              Mendukung Transfer Bank dan QRIS All Payment (GoPay, OVO, Dana, ShopeePay, Mobile Banking). Setelah transfer, cukup unggah bukti pembayaran dan Admin akan memverifikasi langganan Anda.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-sage-200/70 shadow-card">
            <div className="flex items-center gap-2.5 mb-2.5 font-bold text-sm text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
                <HelpCircle className="w-4 h-4" />
              </span>
              <span>Bagaimana jika paket berakhir?</span>
            </div>
            <p className="text-xs text-muted-text leading-relaxed">
              Jika masa aktif berakhir, akun Anda otomatis turun ke paket Free tanpa ada data mata kuliah maupun tugas yang dihapus! Anda tetap dapat melihat seluruh riwayat tugas Anda.
            </p>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
