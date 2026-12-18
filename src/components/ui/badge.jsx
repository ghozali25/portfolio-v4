import React from "react";
import { cn } from "../../lib/utils";

// shadcn/ui Badge, adapted to this project's palette.
const variants = {
  default: "border-transparent bg-indigo-600 text-white hover:bg-indigo-600/90",
  secondary: "border-transparent bg-slate-100 text-slate-700 hover:bg-slate-100/80",
  outline: "border-slate-200 text-slate-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-600",
  warning: "border-amber-200 bg-amber-50 text-amber-600",
  destructive: "border-transparent bg-red-600 text-white hover:bg-red-600/90",
};

function Badge({ className, variant = "default", ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors whitespace-nowrap",
        variants[variant] || variants.default,
        className
      )}
      {...props}
    />
  );
}

export { Badge };
