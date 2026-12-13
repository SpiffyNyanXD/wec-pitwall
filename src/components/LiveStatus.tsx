import * as React from "react";
import { cn } from "@/lib/utils";

export interface LiveStatusProps extends React.HTMLAttributes<HTMLDivElement> {
  politeness?: "polite" | "assertive";
  srOnly?: boolean;
}

const LiveStatus = React.forwardRef<HTMLDivElement, LiveStatusProps>(
  ({ politeness = "polite", srOnly = false, className, children, ...props }, ref) => {
    const role = politeness === "assertive" ? "alert" : "status";

    return (
      <div
        ref={ref}
        role={role}
        aria-live={politeness}
        aria-atomic="true"
        className={cn(srOnly && "sr-only", className)}
        {...props}
      >
        {children}
      </div>
    );
  },
);

LiveStatus.displayName = "LiveStatus";

export { LiveStatus };
export default LiveStatus;
