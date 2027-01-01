import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24C6A5]/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-[#24C6A5] text-[#101820] hover:bg-[#1FB092] font-semibold",
        secondary:
          "bg-[#202D38] text-[#F0F5F5] border border-[#283745] hover:bg-[#263542]",
        outline:
          "border border-[#36495A] bg-transparent text-[#F0F5F5] hover:bg-[#202D38]",
        ghost: "text-[#A6B5BC] hover:bg-[#202D38] hover:text-[#F0F5F5]",
        destructive:
          "bg-[#E05252]/15 text-[#E05252] border border-[#E05252]/30 hover:bg-[#E05252]/25",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-lg px-6",
        icon: "h-9 w-9",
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
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
