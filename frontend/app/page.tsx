import Link from "next/link";
import { Footer } from "@/components/Footer";
import { LandingPricingSection } from "@/components/LandingPricingSection";

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-cloud text-ink">
      {/* Hero */}
      <section id="beranda" className="relative isolate overflow-hidden bg-cream">
        <div className="absolute inset-0 dot-pattern opacity-40" />
        <div className="hero-glow absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-14 sm:pt-20 md:pb-28 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sage-300/70 bg-white/75 px-3.5 py-2 text-xs font-semibold text-sage-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-sage-600" />
              Teman produktif mahasiswa
            </div>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[3.65rem]">
              Tugas tertata,
              <br className="hidden sm:block" />{" "}
              <span className="text-sage-600">kuliah lebih</span> tenang.
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-muted-text sm:text-lg lg:mx-0">
              Catat semua tugas, atur deadline, dan dapatkan pengingat otomatis melalui WhatsApp. Fokus belajar tanpa khawatir ada tugas yang terlupakan.
            </p>
            <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sage-600 px-6 py-3.5 text-sm font-bold text-white shadow-soft transition hover:-translate-y-0.5 hover:bg-sage-700 sm:w-auto"
              >
                Mulai Sekarang — Gratis <span>↗</span>
              </Link>
              <a
                href="#cara-kerja"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sage-300 bg-white/75 px-6 py-3.5 text-sm font-bold text-sage-800 transition hover:bg-white sm:w-auto"
              >
                Lihat Cara Kerja <span>↓</span>
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs font-medium text-muted-text lg:justify-start">
              <span className="inline-flex items-center gap-2">
                <span className="text-sage-600">✓</span> Gratis untuk memulai
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-sage-600">✓</span> Pengingat otomatis
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="text-sage-600">✓</span> Mudah digunakan
              </span>
            </div>
          </div>

          {/* Product Preview Card */}
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="absolute -left-8 top-12 h-28 w-28 rounded-full bg-sage-200/80 blur-2xl" />
            <div className="absolute -right-5 bottom-4 h-36 w-36 rounded-full bg-white blur-2xl" />
            <div className="relative rounded-[1.75rem] border border-white bg-white/80 p-3 shadow-soft backdrop-blur">
              <div className="rounded-[1.25rem] bg-sage-50 p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-muted-text">Ruang kerja kamu</p>
                    <h3 className="mt-1 text-xl font-bold text-ink">Halo, Alya! 👋</h3>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-200 text-sm font-bold text-sage-800">
                    A
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-3 gap-2.5">
                  <div className="rounded-2xl bg-white p-3 shadow-sm">
                    <p className="text-[11px] font-medium text-muted-text">Total tugas</p>
                    <p className="mt-1 text-2xl font-bold text-ink">08</p>
                  </div>
                  <div className="rounded-2xl bg-white p-3 shadow-sm">
                    <p className="text-[11px] font-medium text-muted-text">Selesai</p>
                    <p className="mt-1 text-2xl font-bold text-sage-600">05</p>
                  </div>
                  <div className="rounded-2xl bg-white p-3 shadow-sm">
                    <p className="text-[11px] font-medium text-muted-text">Mendekati</p>
                    <p className="mt-1 text-2xl font-bold text-amber-600">03</p>
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-ink">Tugas mendatang</h4>
                  <span className="text-xs font-semibold text-sage-700">Lihat semua →</span>
                </div>
                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center gap-3 rounded-2xl border border-sage-100 bg-white p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-sage-700">
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                        <path d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                        <path d="M14 3v6h5M9 14h6M9 17h6" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink">Laporan Analisis Algoritma</p>
                      <p className="mt-1 text-[11px] text-muted-text">Pemrograman · Individu</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600">
                      Besok
                    </span>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl border border-sage-100 bg-white p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                        <path d="M4 5h16v14H4zM8 9h8M8 13h5" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink">Rangkuman Materi UI/UX</p>
                      <p className="mt-1 text-[11px] text-muted-text">Desain Interaksi · Kelompok</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                      3 hari
                    </span>
                  </div>

                  <div className="flex items-center gap-3 rounded-2xl border border-sage-100 bg-white p-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-sage-700">
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                        <circle cx="12" cy="12" r="8" />
                        <path d="M12 8v4l3 2" />
                      </svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-ink">Kuis Basis Data</p>
                      <p className="mt-1 text-[11px] text-muted-text">Basis Data · Individu</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-sage-100 px-2.5 py-1 text-[11px] font-bold text-sage-700">
                      1 minggu
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sage-700 p-4 text-white">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold">Pengingat aktif</p>
                    <p className="mt-0.5 text-[11px] text-white/75">
                      Kami akan mengingatkan sebelum deadline.
                    </p>
                  </div>
                  <span className="ml-auto h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-300" />
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-2xl border border-sage-100 bg-white px-4 py-3 shadow-soft sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 font-bold">
                ✓
              </span>
              <div>
                <p className="text-xs font-bold text-ink">Satu tugas selesai!</p>
                <p className="text-[11px] text-muted-text">Produktif hari ini</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-sage-100 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-3 px-5 py-7 text-center sm:flex-row sm:gap-8 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-text">
            Dibuat untuk keseharian mahasiswa
          </p>
          <span className="hidden h-5 w-px bg-sage-200 sm:block" />
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-semibold text-sage-700">
            <span>Atur tugas lebih rapi</span>
            <span>•</span>
            <span>Ingat setiap deadline</span>
            <span>•</span>
            <span>Belajar lebih tenang</span>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="cara-kerja" className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
              Semudah itu
            </span>
            <h2 className="mt-3 text-3xl font-bold tracking-[-0.028em] text-ink sm:text-4xl">
              Tiga langkah, tugas lebih terkendali.
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-text sm:text-base">
              Tidak perlu cara yang rumit. Mulai dari mencatat tugas hingga menerima pengingat, semuanya dibuat sederhana.
            </p>
          </div>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <article className="rounded-3xl border border-sage-100 bg-cloud p-7 transition hover:-translate-y-1 hover:shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-200 text-sage-800">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path d="M7 3h10a2 2 0 0 1 2 2v16l-7-4-7 4V5a2 2 0 0 1 2-2Z" />
                    <path d="M9 8h6M9 11h6" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-sage-300">01</span>
              </div>
              <h3 className="mt-6 text-lg font-bold text-ink">Catat tugas kuliah</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Masukkan nama tugas, mata kuliah, dan tanggal deadline. Semua tersimpan rapi dalam satu tempat.
              </p>
            </article>

            <article className="rounded-3xl border border-sage-100 bg-cloud p-7 transition hover:-translate-y-1 hover:shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-sage-800">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-sage-300">02</span>
              </div>
              <h3 className="mt-6 text-lg font-bold text-ink">Atur waktu pengingat</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Pilih kapan kamu ingin diingatkan. Sesuaikan pengingat agar tidak ada deadline yang terlewat.
              </p>
            </article>

            <article className="rounded-3xl border border-sage-100 bg-cloud p-7 transition hover:-translate-y-1 hover:shadow-card">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-100 text-sage-800">
                  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.7">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                  </svg>
                </span>
                <span className="text-sm font-bold text-sage-300">03</span>
              </div>
              <h3 className="mt-6 text-lg font-bold text-ink">Terima notifikasi</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Dapatkan notifikasi pengingat melalui WhatsApp sesuai jadwal yang sudah kamu tentukan.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="fitur" className="bg-sage-50 py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-2 lg:gap-20 lg:px-8">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
              Lebih dari sekadar catatan
            </span>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-[-0.028em] text-ink sm:text-4xl">
              Semua yang kamu butuhkan untuk kuliah lebih teratur.
            </h2>
            <p className="mt-5 max-w-xl text-sm leading-7 text-muted-text sm:text-base">
              Taskly membantu mengurangi hal-hal kecil yang sering membuat kewalahan, supaya kamu bisa memberi lebih banyak perhatian pada proses belajar.
            </p>
            <Link
              href="/register"
              className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-sage-700 hover:text-sage-800"
            >
              Kenali Taskly lebih lanjut <span>→</span>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-3xl border border-white bg-white p-6 shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M4 5h16v15H4zM8 3v4M16 3v4M4 10h16M8 14h3" />
                </svg>
              </span>
              <h3 className="mt-5 font-bold text-ink">Manajemen tugas</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Catat, kelompokkan, dan pantau semua tugas kuliah dengan mudah.
              </p>
            </article>

            <article className="rounded-3xl border border-white bg-white p-6 shadow-card sm:translate-y-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-sage-700">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                </svg>
              </span>
              <h3 className="mt-5 font-bold text-ink">Pengingat otomatis</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Notifikasi dikirim sebelum tenggat sesuai jadwal pilihanmu.
              </p>
            </article>

            <article className="rounded-3xl border border-white bg-white p-6 shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-sage-700">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <path d="M4 19V5M4 19h17" />
                  <path d="m7 15 4-4 3 2 5-6" />
                </svg>
              </span>
              <h3 className="mt-5 font-bold text-ink">Ringkasan progres</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Lihat tugas yang selesai, sedang berjalan, dan segera jatuh tempo.
              </p>
            </article>

            <article className="rounded-3xl border border-white bg-white p-6 shadow-card sm:translate-y-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-100 text-sage-700">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7">
                  <rect x="4" y="4" width="16" height="16" rx="3" />
                  <path d="m8 12 2.5 2.5L16 9" />
                </svg>
              </span>
              <h3 className="mt-5 font-bold text-ink">Akses praktis</h3>
              <p className="mt-2 text-sm leading-6 text-muted-text">
                Tampilan ringan dan nyaman digunakan dari laptop, tablet, maupun ponsel.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* WhatsApp reminder showcase */}
      <section className="bg-white py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 lg:grid-cols-2 lg:gap-20 lg:px-8">
          <div className="order-2 lg:order-1">
            <div className="mx-auto max-w-md rounded-[2rem] border border-sage-100 bg-[#F0F5EF] p-4 shadow-soft">
              <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage-600 text-xs font-bold text-white">
                    T
                  </div>
                  <div>
                    <p className="text-sm font-bold text-ink">Taskly Reminder</p>
                    <p className="text-[11px] text-emerald-600">online</p>
                  </div>
                  <span className="ml-auto text-[11px] text-muted-text">09.00</span>
                </div>
              </div>

              <div className="ml-auto mt-4 max-w-[88%] rounded-2xl rounded-tr-sm bg-[#DCF3D7] p-4 text-xs leading-5 text-ink shadow-sm">
                <p className="font-bold">Halo, Alya! 👋</p>
                <p className="mt-2">
                  Jangan lupa, tugas kuliahmu akan segera jatuh tempo.
                </p>
                <div className="mt-3 rounded-xl bg-white/75 p-3">
                  <p>
                    <span className="font-bold">Tugas:</span> Laporan Analisis Algoritma
                  </p>
                  <p>
                    <span className="font-bold">Mata Kuliah:</span> Algoritma
                  </p>
                  <p>
                    <span className="font-bold">Deadline:</span> Besok, 23.59 WIB
                  </p>
                </div>
                <p className="mt-2 text-sage-800">Semangat mengerjakan tugasnya! 🌱</p>
                <p className="mt-2 text-right text-[10px] text-muted-text">09.00 ✓✓</p>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-sage-100 bg-white px-3 py-3 text-[11px] font-semibold text-sage-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Contoh tampilan pesan pengingat
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-sage-700">
              Pengingat yang datang tepat waktu
            </span>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-[-0.028em] text-ink sm:text-4xl">
              Biar WhatsApp yang mengingatkan, bukan kamu yang harus mengingat semuanya.
            </h2>
            <p className="mt-5 text-sm leading-7 text-muted-text sm:text-base">
              Saat jadwal semakin padat, pengingat otomatis bisa jadi teman kecil yang membantu. Kamu cukup mencatat tugas dan mengatur waktunya.
            </p>
            <ul className="mt-7 space-y-3 text-sm font-medium text-ink">
              <li className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs text-sage-700">
                  ✓
                </span>
                Pesan pengingat yang jelas dan ringkas
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs text-sage-700">
                  ✓
                </span>
                Jadwal pengingat dapat disesuaikan
              </li>
              <li className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sage-100 text-xs text-sage-700">
                  ✓
                </span>
                Informasi tugas langsung dalam pesan
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Dynamic Pricing from Backend */}
      <LandingPricingSection />

      {/* CTA */}
      <section className="bg-sage-700 px-5 py-20 text-center text-white sm:py-24">
        <div className="mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-sage-100">
            <span className="h-2 w-2 rounded-full bg-sage-200" /> Mulai langkah kecil hari ini
          </span>
          <h2 className="mt-6 text-3xl font-bold leading-tight tracking-[-0.028em] sm:text-4xl">
            Lebih sedikit lupa. Lebih banyak yang selesai.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-sage-100">
            Atur tugas kuliahmu dengan lebih tenang. Mulai gunakan Taskly secara gratis dan rasakan bedanya.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-cream px-6 py-3.5 text-sm font-bold text-sage-800 shadow-soft transition hover:-translate-y-0.5 hover:bg-white"
          >
            Buat Akun Gratis <span>↗</span>
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
