import * as React from "react";
import { cn } from "@/lib/utils";

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, children, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          "w-full h-11 sm:h-10 px-3.5 text-base sm:text-sm bg-white border rounded-xl transition-all text-ink cursor-pointer",
          "focus:outline-none focus:ring-2 focus:ring-sage-600/20 focus:border-sage-600",
          "disabled:bg-sage-50/60 disabled:cursor-not-allowed",
          error
            ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
            : "border-sage-200",
          className
        )}
        {...props}
      >
        {children}
      </select>
    );
  }
);
Select.displayName = "Select";
