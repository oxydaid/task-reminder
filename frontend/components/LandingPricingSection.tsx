"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Plan } from "@/types";
import { formatRupiah } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";

const FALLBACK_PLANS: Plan[] = [
  {
    id: "1",
    name: "Free",
    slug: "free",
    description: "Untuk mulai membangun kebiasaan mencatat tugas.",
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
    description: "Untuk aktivitas kuliah yang lebih padat.",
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
    description: "Untuk kamu yang ingin lebih leluasa mengatur banyak tugas.",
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
    description: "Kapasitas maksimal untuk mahasiswa aktif dan organisasi.",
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

export function LandingPricingSection() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<Plan[]>(() => {
    return api.peekCache<Plan[]>("/plans") || [];
  });
  const [loading, setLoading] = useState<boolean>(() => {
    return !api.peekCache<Plan[]>("/plans");
  });

  useEffect(() => {
    let active = true;
    async function loadPlans() {
      try {
        const data = await api.getCached<Plan[]>("/plans", 5 * 60 * 1000);
        if (!active) return;
        const activePlans = (data || []).filter((p) => p.is_active !== false);
        setPlans(activePlans.length > 0 ? activePlans : FALLBACK_PLANS);
      } catch {
        if (!active) return;
        setPlans((prev) => (prev.length > 0 ? prev : FALLBACK_PLANS));
      } finally {
        if (active) setLoading(false);
      }
    }
    loadPlans();
    return () => {
      active = false;
    };
  }, []);

  const gridClass =
    plans.length === 3
      ? "mx-auto mt-12 grid max-w-5xl gap-5 md:grid-cols-3"
      : "mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4";

  return (
    <section id="harga" className="bg-cream py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
            Paket fleksibel
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Mulai dari yang sederhana.
          </h2>
          <p className="mt-4 text-sm leading-6 text-muted-text sm:text-base">
            Coba gratis terlebih dahulu. Tingkatkan paket kapan pun saat kebutuhanmu bertambah.
          </p>
        </div>

        {loading && plans.length === 0 ? (
          <div className="mx-auto mt-12 grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="h-80 animate-pulse rounded-3xl border border-sage-200 bg-white/80 p-7"
              />
            ))}
          </div>
        ) : (
          <div className={gridClass}>
            {plans.map((plan) => {
              const isFree = plan.price === 0;
              const isPopular = plan.slug === "basic" || plan.slug === "sibuk";
              const targetHref = isFree
                ? user
                  ? "/dashboard"
                  : "/register"
                : user
                ? `/checkout?plan=${plan.id}`
                : `/login?redirect=/checkout?plan=${plan.id}`;

              return (
                <article
                  key={plan.id}
                  className={
                    isPopular
                      ? "relative flex flex-col justify-between rounded-3xl border-2 border-sage-600 bg-white p-7 shadow-soft"
                      : "flex flex-col justify-between rounded-3xl border border-sage-200 bg-white p-7 shadow-card"
                  }
                >
                  <div>
                    {isPopular ? (
                      <span className="absolute right-5 top-5 rounded-full bg-sage-100 px-3 py-1 text-[11px] font-bold text-sage-700">
                        Pilihan populer
                      </span>
                    ) : null}

                    <p
                      className={`text-sm font-bold ${
                        isPopular ? "text-sage-700" : "text-muted-text"
                      }`}
                    >
                      {plan.name}
                    </p>

                    <h3 className="mt-4 text-3xl font-bold text-ink">
                      {isFree ? (
                        "Gratis"
                      ) : (
                        <>
                          {formatRupiah(plan.price)}
                          <span className="text-sm font-semibold text-muted-text">
                            /bulan
                          </span>
                        </>
                      )}
                    </h3>

                    <p className="mt-2 min-h-[40px] text-sm text-muted-text">
                      {plan.description || "Paket pengingat tugas kuliah otomatis."}
                    </p>

                    <div className="my-6 h-px bg-sage-100" />

                    <ul className="space-y-3 text-sm text-muted-text">
                      <li>✓ Maksimal {plan.course_limit} mata kuliah</li>
                      <li>✓ Maksimal {plan.task_limit} tugas aktif</li>
                      <li>✓ {plan.notification_limit || 3} pengingat WhatsApp aktif</li>
                      <li>✓ Ringkasan progres &amp; deadline</li>
                    </ul>
                  </div>

                  <Link
                    href={targetHref}
                    className={
                      isPopular
                        ? "mt-8 block rounded-xl bg-sage-600 px-4 py-3 text-center text-sm font-bold text-white transition hover:bg-sage-700"
                        : "mt-8 block rounded-xl border border-sage-300 px-4 py-3 text-center text-sm font-bold text-sage-700 transition hover:bg-sage-50"
                    }
                  >
                    {isFree
                      ? user
                        ? "Buka Dashboard"
                        : "Mulai Gratis"
                      : `Pilih ${plan.name}`}
                  </Link>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8 text-center">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-sage-700 transition hover:text-sage-800"
          >
            <span>Bandingkan semua detail paket &amp; metode pembayaran</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
