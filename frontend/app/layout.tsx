import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { AppShell } from "@/components/AppShell";
import { cn } from "@/lib/utils";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Taskly — Pengingat Tugas Kuliah Otomatis via WhatsApp",
  description:
    "Kelola tugas kuliah, pantau deadline, dan dapatkan pengingat otomatis melalui WhatsApp agar tidak ada tugas yang terlewat.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
    apple: "/icons/icon-192x192.svg",
  },
  openGraph: {
    title: "Taskly — Pengingat Tugas Kuliah Otomatis via WhatsApp",
    description:
      "Catat tugas kuliah, kelola deadline, dan dapatkan notifikasi WhatsApp otomatis sebelum tugas terlambat.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#7C8B7D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={cn(plusJakartaSans.variable, plusJakartaSans.className, "font-sans")}>
      <body className="min-h-screen bg-cloud text-ink antialiased flex flex-col">
        <AuthProvider>
          <AppShell>{children}</AppShell>
          <Toaster
            position="top-right"
            expand={true}
            richColors
            closeButton
            duration={3500}
            visibleToasts={4}
            offset={{ top: "76px", right: "20px" }}
            mobileOffset={{ top: "72px", left: "16px", right: "16px" }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
