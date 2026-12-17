"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  CheckSquare,
  BookOpen,
  Sparkles,
  Settings,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const { user, isAdmin } = useAuth();

  if (!user) return null;
  const isAppPage =
    pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
  if (!isAppPage) return null;

  const links = [
    {
      href: "/dashboard",
      label: "Overview",
      icon: LayoutGrid,
      active: pathname === "/dashboard",
    },
    {
      href: "/dashboard/tasks",
      label: "Tugas",
      icon: CheckSquare,
      active: pathname.startsWith("/dashboard/tasks"),
    },
    {
      href: "/dashboard/courses",
      label: "Kuliah",
      icon: BookOpen,
      active: pathname.startsWith("/dashboard/courses"),
    },
    {
      href: "/dashboard/subscription",
      label: "Paket",
      icon: Sparkles,
      active: pathname.startsWith("/dashboard/subscription"),
    },
    {
      href: "/dashboard/settings",
      label: "Setelan",
      icon: Settings,
      active: pathname.startsWith("/dashboard/settings"),
    },
  ];

  if (isAdmin) {
    links.push({
      href: "/admin",
      label: "Admin",
      icon: ShieldAlert,
      active: pathname.startsWith("/admin"),
    });
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-sage-200/80 px-2 pt-1.5 safe-area-pb shadow-soft">
      <div className="flex items-center justify-around gap-0.5">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-1.5 px-2.5 rounded-xl transition-colors min-w-0",
                item.active
                  ? "text-sage-700 bg-sage-100/90 font-bold"
                  : "text-muted-text hover:text-ink"
              )}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] mt-0.5 truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
