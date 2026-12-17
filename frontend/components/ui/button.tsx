import * as React from "react";
import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center font-bold transition-all duration-150 outline-none select-none disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-sage-600 text-white hover:bg-sage-700 shadow-card btn-primary-glow rounded-xl",
        primary:
          "bg-sage-600 text-white hover:bg-sage-700 shadow-card btn-primary-glow rounded-xl",
        outline:
          "border border-sage-300 bg-white text-sage-800 hover:bg-sage-50 rounded-xl",
        secondary:
          "bg-sage-100 border border-transparent text-sage-800 hover:bg-sage-200/80 shadow-none rounded-xl",
        ghost:
          "text-muted-text hover:text-ink hover:bg-sage-100/80 rounded-xl font-semibold",
        destructive:
          "bg-rose-600 text-white hover:bg-rose-700 shadow-card active:bg-rose-800 rounded-xl",
        "destructive-soft":
          "bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 rounded-xl",
        link: "text-sage-700 underline-offset-4 hover:text-sage-800 hover:underline",
      },
      size: {
        default: "h-10 px-4 text-xs sm:text-sm gap-2",
        md: "h-10 px-4 text-xs sm:text-sm gap-2",
        sm: "h-9 px-3.5 text-xs gap-1.5",
        xs: "h-7 px-2.5 text-[11px] gap-1 rounded-lg",
        lg: "h-12 px-6 text-sm sm:text-base gap-2.5",
        icon: "h-10 w-10 p-0",
        "icon-sm": "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, disabled, children, ...props }, ref) => {
    return (
      <ButtonPrimitive
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {isLoading ? (
          <svg
            className="animate-spin -ml-0.5 mr-1.5 h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : null}
        {children}
      </ButtonPrimitive>
    );
  }
);

Button.displayName = "Button";

export { Button, buttonVariants };
