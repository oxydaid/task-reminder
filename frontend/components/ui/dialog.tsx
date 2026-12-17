"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const DialogContext = React.createContext<{
  onClose?: () => void;
  hasRootTitle?: boolean;
}>({});

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}: DialogProps) {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const contextValue = React.useMemo(
    () => ({
      onClose: () => onOpenChange(false),
      hasRootTitle: Boolean(title),
    }),
    [onOpenChange, title]
  );

  if (!open) return null;

  return (
    <DialogContext.Provider value={contextValue}>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-ink/35 backdrop-blur-sm transition-opacity animate-in fade-in"
          onClick={() => onOpenChange(false)}
        />

        {/* Dialog surface */}
        <div
          role="dialog"
          aria-modal="true"
          className={cn(
            "relative z-10 w-full bg-white rounded-t-3xl sm:rounded-3xl border border-sage-200/70 p-5 sm:p-7 shadow-soft animate-in zoom-in-95 duration-150 max-h-[90dvh] overflow-y-auto",
            maxWidth
          )}
        >
          {/* Subtle mobile bottom-sheet handle */}
          <div className="w-10 h-1 rounded-full bg-sage-200 mx-auto mb-4 sm:hidden" />

          {title ? (
            <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-sage-100">
              <div className="space-y-1">
                <h2 className="text-lg font-extrabold text-ink tracking-tight">{title}</h2>
                {description ? (
                  <p className="text-xs sm:text-sm text-muted-text leading-relaxed">
                    {description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-text hover:text-ink hover:bg-sage-100 transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : null}

          <div>{children}</div>
        </div>
      </div>
    </DialogContext.Provider>
  );
}

export function DialogContent({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("space-y-4", className)} {...props}>
      {children}
    </div>
  );
}

export function DialogHeader({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  const { onClose, hasRootTitle } = React.useContext(DialogContext);

  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 pb-4 border-b border-sage-100",
        className
      )}
      {...props}
    >
      <div className="flex flex-col space-y-1 min-w-0 flex-1">{children}</div>
      {!hasRootTitle && onClose ? (
        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-muted-text hover:text-ink hover:bg-sage-100 transition-colors cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
}

export function DialogTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-lg font-extrabold text-ink tracking-tight", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs sm:text-sm text-muted-text leading-relaxed", className)}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center justify-end gap-2.5 pt-4 border-t border-sage-100",
        className
      )}
      {...props}
    />
  );
}
