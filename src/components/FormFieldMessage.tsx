import * as React from "react";
import { cn } from "@/lib/utils";

export interface FormFieldMessageProps extends React.HTMLAttributes<HTMLParagraphElement> {
  id: string;
  message?: string | null;
}

const FormFieldMessage = React.forwardRef<HTMLParagraphElement, FormFieldMessageProps>(
  ({ id, message, className, ...props }, ref) => {
    if (!message) {
      return null;
    }

    return (
      <p
        ref={ref}
        id={id}
        className={cn("text-xs text-destructive mt-1 break-words leading-snug", className)}
        {...props}
      >
        {message}
      </p>
    );
  },
);

FormFieldMessage.displayName = "FormFieldMessage";

export { FormFieldMessage };
export default FormFieldMessage;
