"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  CheckSquare,
  BookOpen,
  Sparkles,
  CreditCard,
  Settings,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  Users,
  Layers,
  QrCode,
  LayoutDashboard,
  ReceiptText,
  Bell,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/BrandLogo";
import { Navbar } from "@/components/Navbar";
import { BottomNav } from "@/components/BottomNav";
import { cn } from "@/lib/utils";

const AUTH_ROUTES = [
  "/login",
  "/register",
  "/verify",
  "/forgot-password",
  "/reset-password",
];

const MENU_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, exact: true },
  { href: "/dashboard/tasks", label: "Tugas", icon: CheckSquare },
  { href: "/dashboard/courses", label: "Mata Kuliah", icon: BookOpen },
  { href: "/dashboard/subscription", label: "Langganan", icon: Sparkles },
  { href: "/dashboard/transactions", label: "Transaksi", icon: CreditCard },
  { href: "/dashboard/settings", label: "Pengaturan", icon: Settings },
];

const ADMIN_SUB_ITEMS = [
  { href: "/admin", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/admin/transactions", label: "Transaksi", icon: ReceiptText },
  { href: "/admin/subscriptions", label: "Langganan", icon: Sparkles },
  { href: "/admin/payment-methods", label: "Metode Bayar", icon: CreditCard },
  { href: "/admin/users", label: "Pengguna", icon: Users },
  { href: "/admin/plans", label: "Paket", icon: Layers },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: QrCode },
  { href: "/admin/settings", label: "Notifikasi", icon: Bell },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isAdmin, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAuthPage = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const isAppRoute =
    pathname.startsWith("/dashboard") || pathname.startsWith("/admin");

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);

  if (isAuthPage) {
    return <main className="flex-1">{children}</main>;
  }

  if (!isAppRoute) {
    return (
      <>
        <Navbar />
        <main className="flex-1">{children}</main>
      </>
    );
  }

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "T";
  const inAdminArea = pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-cloud text-ink">
      {/* Mobile & Tablet backdrop overlay */}
      {sidebarOpen ? (
        <div
          className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      {/* Sidebar (Fixed on Desktop lg+, Slide-over drawer on Tablet & Mobile) */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col border-r border-sage-200/70 bg-sage-50 transition-transform duration-300 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Logo + Mobile Close */}
        <div className="flex items-center justify-between px-6 pb-4 pt-6">
          <BrandLogo href={user ? "/dashboard" : "/"} size="lg" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-text hover:bg-sage-100 hover:text-ink lg:hidden cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-4 py-2">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-500">
            Menu
          </p>
          <ul className="space-y-1 text-sm font-semibold">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition",
                      active
                        ? "bg-white text-sage-800 shadow-card"
                        : "text-muted-text hover:bg-white/70 hover:text-sage-800"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition",
                        active
                          ? "bg-sage-600 text-white"
                          : "bg-sage-100 text-sage-700 group-hover:bg-sage-200"
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="truncate">{item.label}</span>
                    {active ? (
                      <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-sage-600" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>

          {isAdmin ? (
            <div className="mt-6">
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-sage-500">
                Administrator
              </p>
              <ul className="space-y-1 text-sm font-semibold">
                <li>
                  <Link
                    href="/admin"
                    className={cn(
                      "group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition",
                      inAdminArea
                        ? "bg-white text-amber-800 shadow-card"
                        : "text-muted-text hover:bg-white/70 hover:text-amber-700"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition",
                        inAdminArea
                          ? "bg-amber-500 text-white"
                          : "bg-amber-50 text-amber-600 group-hover:bg-amber-100"
                      )}
                    >
                      <ShieldAlert className="h-[18px] w-[18px]" />
                    </span>
                    <span>Admin Panel</span>
                    {inAdminArea ? (
                      <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    ) : null}
                  </Link>
                </li>
              </ul>

              {inAdminArea ? (
                <ul className="mt-2 ml-4 pl-3 border-l border-sage-200 space-y-1 text-xs font-semibold">
                  {ADMIN_SUB_ITEMS.map((sub) => {
                    const SubIcon = sub.icon;
                    const subActive = sub.exact
                      ? pathname === sub.href
                      : pathname.startsWith(sub.href);
                    return (
                      <li key={sub.href}>
                        <Link
                          href={sub.href}
                          className={cn(
                            "flex items-center gap-2.5 rounded-xl px-3 py-2 transition",
                            subActive
                              ? "bg-sage-600 text-white shadow-xs"
                              : "text-muted-text hover:bg-white/70 hover:text-ink"
                          )}
                        >
                          <SubIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{sub.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          ) : null}
        </nav>

        {/* User Footer Card */}
        {user ? (
          <div className="border-t border-sage-200/70 p-4">
            <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-200 text-sm font-bold text-sage-800">
                {userInitial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                <p className="truncate text-xs text-muted-text">
                  {user.whatsapp_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                title="Keluar"
                aria-label="Keluar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-text transition hover:bg-sage-50 hover:text-ink cursor-pointer"
              >
                <LogOut className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        ) : null}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-[272px]">
        {/* Mobile & Tablet Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-sage-200/70 bg-cloud/90 px-4 sm:px-6 py-3 backdrop-blur-xl lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-sage-200 bg-white text-sage-800 shadow-card cursor-pointer"
            aria-label="Buka menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <BrandLogo href={user ? "/dashboard" : "/"} size="sm" />

          <Link
            href="/dashboard/settings"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-200 text-sm font-bold text-sage-800"
            aria-label="Pengaturan Akun"
          >
            {userInitial}
          </Link>
        </header>

        <main className="flex-1">{children}</main>
        <BottomNav />
      </div>
    </div>
  );
}
