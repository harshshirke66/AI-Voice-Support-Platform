import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border",
  {
    variants: {
      variant: {
        default: "bg-[#24C6A5]/15 text-[#24C6A5] border-[#24C6A5]/30",
        secondary: "bg-[#202D38] text-[#A6B5BC] border-[#283745]",
        warning: "bg-[#E5A93B]/15 text-[#E5A93B] border-[#E5A93B]/30",
        destructive: "bg-[#E05252]/15 text-[#E05252] border-[#E05252]/30",
        info: "bg-sky-500/15 text-sky-300 border-sky-500/30",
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

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
