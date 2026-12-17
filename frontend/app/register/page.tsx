"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Smartphone, User, AlertCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function RegisterPage() {
  const router = useRouter();
  const { register, login } = useAuth();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpStep, setOtpStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Nama lengkap wajib diisi");
      return;
    }
    if (!phone.trim()) {
      setError("Nomor WhatsApp wajib diisi");
      return;
    }
    if (password.length < 8) {
      setError("Password minimal 8 karakter");
      return;
    }

    setLoading(true);
    try {
      if (otpStep) {
        if (await login(phone, password, otp)) router.push("/dashboard");
      } else {
        await register(name, phone, password);
        setOtpStep(true);
      }
    } catch (err: any) {
      setError(err.message || "Gagal mendaftar. Silakan coba lagi.");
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
            Daftar gratis untuk mulai mengatur pengingat tugas
          </p>
        </div>

        <Card className="border-white shadow-soft">
          <CardHeader>
            <CardTitle className="text-lg">Buat Akun Baru</CardTitle>
            <CardDescription>Cukup nomor WhatsApp dan password</CardDescription>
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
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-3.5 sm:top-3 text-muted-text" />
                  <Input
                    type="text"
                    placeholder="Contoh: Budi Pratama"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="pl-10"
                    disabled={loading || otpStep}
                    autoComplete="name"
                  />
                </div>
              </div>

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
                <span className="text-[11px] text-muted-text mt-1 block">
                  Format: 08xx, +62xx, atau 62xx
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-3.5 sm:top-3 text-muted-text" />
                  <Input
                    type="password"
                    placeholder="Minimal 8 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    disabled={loading || otpStep}
                    autoComplete="new-password"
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
                {otpStep ? "Verifikasi" : "Daftar Akun"}
              </Button>
            </form>

            <div className="mt-6 pt-4 border-t border-sage-100 text-center text-xs text-muted-text">
              Sudah memiliki akun?{" "}
              <Link href="/login" className="font-bold text-sage-700 hover:underline">
                Masuk di sini
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
