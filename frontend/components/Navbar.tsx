"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const isLanding = pathname === "/";

  return (
    <header className="sticky top-0 z-50 border-b border-sage-200/70 bg-cloud/90 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3.5">
        <BrandLogo href={user ? "/dashboard" : "/"} size="md" />

        {/* Desktop & Tablet Nav Links */}
        <div className="hidden items-center gap-7 text-sm font-semibold text-muted-text md:flex">
          <Link
            href={isLanding ? "#beranda" : "/"}
            className={`transition hover:text-sage-700 ${
              pathname === "/" ? "text-sage-700" : ""
            }`}
          >
            Beranda
          </Link>
          <Link
            href={isLanding ? "#fitur" : "/#fitur"}
            className="transition hover:text-sage-700"
          >
            Fitur
          </Link>
          <Link
            href={isLanding ? "#cara-kerja" : "/#cara-kerja"}
            className="transition hover:text-sage-700"
          >
            Cara Kerja
          </Link>
          <Link
            href="/pricing"
            className={`transition hover:text-sage-700 ${
              pathname === "/pricing" ? "text-sage-700" : ""
            }`}
          >
            Harga
          </Link>
        </div>

        {/* Desktop & Tablet Right Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link href="/dashboard">
                <Button size="sm" className="gap-1.5">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Dashboard</span>
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => logout()}
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-sage-700 transition hover:bg-sage-100"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-sage-600 px-5 py-2.5 text-sm font-bold text-white shadow-card transition hover:bg-sage-700"
              >
                Mulai Gratis <span className="ml-1">↗</span>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Right Actions + Hamburger */}
        <div className="flex items-center gap-2 md:hidden">
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-xl bg-sage-600 px-3.5 py-2 text-xs font-bold text-white shadow-card"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              href="/register"
              className="rounded-xl bg-sage-600 px-3.5 py-2 text-xs font-bold text-white shadow-card"
            >
              Mulai Gratis
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-sage-200 bg-white text-sage-800 cursor-pointer"
            aria-label={mobileMenuOpen ? "Tutup navigasi" : "Buka navigasi"}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen ? (
        <div className="border-t border-sage-200/70 bg-cloud px-4 pb-4 pt-3 md:hidden">
          <div className="flex flex-col space-y-1 text-sm font-semibold">
            <Link
              href={isLanding ? "#beranda" : "/"}
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2.5 text-ink hover:bg-sage-100/80"
            >
              Beranda
            </Link>
            <Link
              href={isLanding ? "#fitur" : "/#fitur"}
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2.5 text-muted-text hover:bg-sage-100/80 hover:text-ink"
            >
              Fitur
            </Link>
            <Link
              href={isLanding ? "#cara-kerja" : "/#cara-kerja"}
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2.5 text-muted-text hover:bg-sage-100/80 hover:text-ink"
            >
              Cara Kerja
            </Link>
            <Link
              href="/pricing"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3 py-2.5 text-muted-text hover:bg-sage-100/80 hover:text-ink"
            >
              Harga
            </Link>
          </div>
          <div className="mt-3 pt-3 border-t border-sage-200/70 flex items-center gap-2">
            {user ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar</span>
              </Button>
            ) : (
              <>
                <Link href="/login" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">
                    Masuk
                  </Button>
                </Link>
                <Link href="/register" className="flex-1" onClick={() => setMobileMenuOpen(false)}>
                  <Button size="sm" className="w-full">
                    Daftar Gratis
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
