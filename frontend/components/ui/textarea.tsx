import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={cn(
          "w-full min-h-[88px] p-3.5 text-base sm:text-sm bg-white border rounded-xl transition-all text-ink placeholder:text-muted-text/70",
          "focus:outline-none focus:ring-2 focus:ring-sage-600/20 focus:border-sage-600",
          "disabled:bg-sage-50/60 disabled:cursor-not-allowed",
          error
            ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
            : "border-sage-200",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";
