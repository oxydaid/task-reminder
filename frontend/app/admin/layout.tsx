"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShieldAlert,
  Users,
  Layers,
  QrCode,
  LayoutDashboard,
  ReceiptText,
  CreditCard,
  Bell,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, isAdmin } = useAuth();

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) {
      router.push("/dashboard");
    }
  }, [user, loading, isAdmin, router]);

  if (loading || !isAdmin) {
    return (
      <div className="max-w-6xl mx-auto px-5 py-16 flex justify-center text-sm text-muted-text">
        Memeriksa hak akses administrator...
      </div>
    );
  }

  const navItems = [
    { href: "/admin", label: "Ringkasan", icon: LayoutDashboard },
    { href: "/admin/transactions", label: "Transaksi", icon: ReceiptText },
    { href: "/admin/subscriptions", label: "Langganan", icon: Sparkles },
    { href: "/admin/payment-methods", label: "Metode Bayar", icon: CreditCard },
    { href: "/admin/users", label: "Pengguna", icon: Users },
    { href: "/admin/plans", label: "Paket", icon: Layers },
    { href: "/admin/whatsapp", label: "WhatsApp", icon: QrCode },
    { href: "/admin/settings", label: "Notifikasi", icon: Bell },
  ];

  return (
    <div className="min-h-screen bg-cloud">
      {/* Mobile & Tablet Horizontal Admin Sub-navigation (Desktop uses AppShell Sidebar) */}
      <div className="lg:hidden bg-white/95 backdrop-blur-md border-b border-sage-200/70 sticky top-[65px] z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-0">
          <div className="flex items-center gap-1.5 py-1 sm:py-3 shrink-0">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-700">
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1.5 sm:py-2 whitespace-nowrap -mx-4 px-4 sm:mx-0 sm:px-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? "bg-sage-600 text-white shadow-card"
                      : "text-muted-text hover:text-ink hover:bg-sage-100/70"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-28 md:py-8 lg:py-10">
        {children}
      </div>
    </div>
  );
}
