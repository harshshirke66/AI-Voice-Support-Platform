import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium border",
  {
    variants: {
      variant: {
        default: "bg-[#22C55E]/12 text-[#4ADE80] border-[#22C55E]/25",
        secondary: "bg-[#18181C] text-[#A1A1AA] border-[#27272A]",
        warning: "bg-[#F59E0B]/12 text-[#FBBF24] border-[#F59E0B]/25",
        destructive: "bg-[#EF4444]/12 text-[#F87171] border-[#EF4444]/25",
        info: "bg-[#FAFAFA]/10 text-[#E4E4E7] border-[#3F3F46]",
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
