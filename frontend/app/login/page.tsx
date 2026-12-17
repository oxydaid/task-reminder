"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Smartphone, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!phone.trim()) {
      setError("Nomor WhatsApp wajib diisi");
      return;
    }
    if (!password) {
      setError("Password wajib diisi");
      return;
    }

    setLoading(true);
    try {
      const user = await login(phone, password, otpStep ? otp : undefined);
      if (user) router.push("/dashboard");
      else setOtpStep(true);
    } catch (err: any) {
      setError(err.message || "Gagal masuk. Periksa nomor WhatsApp dan password Anda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6 bg-cream overflow-hidden">
      <div className="absolute inset-0 dot-pattern opacity-40" />
      <div className="hero-glow absolute inset-0" />

      <div className="relative w-full max-w-sm">
        <div className="text-center mb-7">
          <BrandLogo href="/" size="lg" />
          <p className="mt-2.5 text-xs text-muted-text">
            Masuk ke akun Anda untuk memantau tugas kuliah
          </p>
        </div>

        <Card className="border-white shadow-soft">
          <CardHeader>
            <CardTitle className="text-lg">Masuk Akun</CardTitle>
            <CardDescription>Gunakan nomor WhatsApp terdaftar</CardDescription>
          </CardHeader>
          <CardContent>
            {error ? (
              <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-600 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Nomor WhatsApp
                </label>
                <div className="relative">
                  <Smartphone className="w-4 h-4 absolute left-3.5 top-3.5 sm:top-3 text-muted-text" />
                  <Input
                    type="tel"
                    placeholder="Contoh: 08123456789"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="pl-10"
                    disabled={loading || otpStep}
                    autoComplete="tel"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-ink">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-[11px] font-semibold text-sage-700 hover:underline"
                  >
                    Lupa Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 sm:top-3 text-muted-text" />
                  <Input
                    type="password"
                    placeholder="Masukkan password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    disabled={loading || otpStep}
                    autoComplete="current-password"
                  />
                </div>
              </div>

              {otpStep ? (
                <div>
                  <label htmlFor="otp" className="block text-xs font-semibold text-ink mb-1.5">
                    Kode OTP (dikirim ke WhatsApp Anda)
                  </label>
                  <Input
                    id="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="6 digit"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    disabled={loading}
                    autoFocus
                  />
                  <button
                    type="button"
                    className="mt-1.5 text-[11px] font-semibold text-sage-700 hover:underline cursor-pointer"
                    onClick={() => {
                      setOtpStep(false);
                      setOtp("");
                      setError(null);
                    }}
                  >
                    Ubah data atau kirim ulang kode (tunggu 1 menit)
                  </button>
                </div>
              ) : null}

              <Button type="submit" className="w-full" isLoading={loading}>
                {otpStep ? "Verifikasi" : "Masuk"}
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-sage-100 text-center text-xs text-muted-text">
              Belum punya akun?{" "}
              <Link href="/register" className="font-bold text-sage-700 hover:underline">
                Daftar Sekarang
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
