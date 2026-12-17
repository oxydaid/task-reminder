"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, ArrowRight, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

function VerifyAccountPageContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function verify() {
      if (!token) {
        setError("Token verifikasi tidak ditemukan di tautan URL.");
        setLoading(false);
        return;
      }

      try {
        await api.post("/auth/verify", { token });
        setSuccess(true);
      } catch (err: any) {
        setError(err.message || "Tautan verifikasi tidak valid atau sudah kedaluwarsa.");
      } finally {
        setLoading(false);
      }
    }

    verify();
  }, [token]);

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6 bg-cream overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-40" />
      <div className="hero-glow absolute inset-0" />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-7">
          <BrandLogo href="/" size="lg" />
          <p className="mt-2.5 text-xs text-muted-text">Verifikasi Akun WhatsApp Anda</p>
        </div>

        <Card className="border-white shadow-soft">
          <CardHeader className="text-center">
            <CardTitle className="text-lg">Verifikasi Akun</CardTitle>
            <CardDescription>Status konfirmasi nomor WhatsApp</CardDescription>
          </CardHeader>
          <CardContent className="text-center py-4 space-y-4">
            {loading ? (
              <div className="py-6 space-y-3">
                <RefreshCw className="w-8 h-8 text-sage-600 animate-spin mx-auto" />
                <p className="text-xs text-muted-text">
                  Memverifikasi akun Anda, harap tunggu...
                </p>
              </div>
            ) : success ? (
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-sm text-ink">Akun Berhasil Diverifikasi!</h3>
                  <p className="text-xs text-muted-text leading-relaxed">
                    Nomor WhatsApp Anda telah terverifikasi secara resmi. Notifikasi tugas kuliah akan otomatis dikirimkan ke nomor ini.
                  </p>
                </div>
                <div className="pt-2">
                  <Link href="/login">
                    <Button variant="primary" className="w-full text-xs">
                      <span>Masuk ke Akun Anda</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
                  <XCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-bold text-sm text-ink">Verifikasi Gagal</h3>
                  <p className="text-xs text-rose-600 leading-relaxed">{error}</p>
                </div>
                <div className="pt-2">
                  <Link href="/login">
                    <Button variant="outline" className="w-full text-xs">
                      Kembali ke Halaman Masuk
                    </Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function VerifyAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4 bg-cream text-xs text-muted-text">
          Memverifikasi akun...
        </div>
      }
    >
      <VerifyAccountPageContent />
    </Suspense>
  );
}
