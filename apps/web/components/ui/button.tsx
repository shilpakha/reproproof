import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-violet-700 text-white hover:bg-violet-800",
        outline:
          "border border-slate-200 bg-white text-slate-900 hover:bg-slate-50",
      },
      size: { default: "px-5 min-h-12 text-sm", sm: "px-4 min-h-10 text-sm" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button(props: ComponentProps<"button">) {
  return <button className={buttonVariants()} {...props} />;
}
