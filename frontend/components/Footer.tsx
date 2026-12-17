import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer() {
  return (
    <footer className="border-t border-sage-100 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 md:flex-row md:items-center md:justify-between lg:px-8">
        <div>
          <BrandLogo href="/" size="sm" />
          <p className="mt-3 text-xs text-muted-text">
            Bantu kamu menjalani kuliah dengan lebih teratur.
          </p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-muted-text">
          <Link href="/#beranda" className="transition hover:text-sage-700">
            Beranda
          </Link>
          <Link href="/#fitur" className="transition hover:text-sage-700">
            Fitur
          </Link>
          <Link href="/#cara-kerja" className="transition hover:text-sage-700">
            Cara Kerja
          </Link>
          <Link href="/pricing" className="transition hover:text-sage-700">
            Harga
          </Link>
          <Link href="/login" className="transition hover:text-sage-700">
            Masuk
          </Link>
          <Link href="/register" className="transition hover:text-sage-700">
            Daftar
          </Link>
        </div>

        <p className="text-xs text-muted-text md:text-right">
          © {new Date().getFullYear()} Taskly. Dibuat untuk mahasiswa.
        </p>
      </div>
    </footer>
  );
}
