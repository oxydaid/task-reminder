import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border transition-colors select-none",
  {
    variants: {
      variant: {
        default: "bg-sage-100 text-sage-800 border-sage-200/80",
        primary: "bg-sage-600 text-white border-transparent",
        secondary: "bg-sage-100 text-sage-700 border-sage-200/70",
        success: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
        warning: "bg-amber-50 text-amber-700 border-amber-200/70",
        error: "bg-rose-50 text-rose-600 border-rose-200/70",
        destructive: "bg-rose-50 text-rose-600 border-rose-200/70",
        outline: "bg-white text-muted-text border-sage-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
