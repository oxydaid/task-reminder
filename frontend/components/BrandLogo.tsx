import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function BrandLogo({ href = "/", size = "md", className }: BrandLogoProps) {
  const iconBox =
    size === "sm"
      ? "h-8 w-8 rounded-lg"
      : size === "lg"
      ? "h-10 w-10 rounded-xl shadow-card"
      : "h-9 w-9 rounded-xl shadow-card";

  const iconSvg =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-5 w-5" : "h-5 w-5";

  const textSize =
    size === "sm"
      ? "text-base font-extrabold"
      : size === "lg"
      ? "text-lg font-extrabold"
      : "text-lg font-bold";

  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-sage-600 text-white",
          iconBox
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={iconSvg}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="5" width="16" height="15" rx="3" />
          <path d="M8 3v4M16 3v4M4 10h16M8 14h3M8 17h6" />
        </svg>
      </span>
      <span className={cn("font-display tracking-tight text-ink", textSize)}>
        taskly<span className="text-sage-600">.</span>
      </span>
    </Link>
  );
}
