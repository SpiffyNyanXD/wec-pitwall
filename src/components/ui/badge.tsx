import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
        hypercar: "bg-badge-hypercar-bg text-badge-hypercar-fg border-badge-hypercar-border",
        lmp2: "bg-badge-lmp2-bg text-badge-lmp2-fg border-badge-lmp2-border",
        lmgt3: "bg-badge-lmgt3-bg text-badge-lmgt3-fg border-badge-lmgt3-border",
        "status-active": "bg-badge-status-active-bg text-badge-status-active-fg border-badge-status-active-border",
        "status-completed": "bg-badge-status-completed-bg text-badge-status-completed-fg border-badge-status-completed-border",
        "tinted-primary": "bg-badge-tinted-primary-bg text-badge-tinted-primary-fg border-badge-tinted-primary-border",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
