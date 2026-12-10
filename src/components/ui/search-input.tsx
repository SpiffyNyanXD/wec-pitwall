import * as React from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface SearchInputProps
  extends Omit<React.ComponentPropsWithoutRef<typeof Input>, "value" | "onChange"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  clearLabel?: string;
  onClear?: () => void;
  showLabel?: boolean;
  containerClassName?: string;
  labelClassName?: string;
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      label,
      value,
      onChange,
      clearLabel,
      onClear,
      showLabel = false,
      containerClassName,
      labelClassName,
      className,
      id,
      type = "text",
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const inputRef = React.useRef<HTMLInputElement | null>(null);

    const setInputRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        inputRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const handleClear = () => {
      if (onClear) {
        onClear();
      } else {
        onChange("");
      }
      inputRef.current?.focus();
    };

    return (
      <div className={cn(containerClassName)}>
        <Label
          htmlFor={inputId}
          className={cn(showLabel ? "mb-2 block" : "sr-only", labelClassName)}
        >
          {label}
        </Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          />
          <Input
            ref={setInputRef}
            id={inputId}
            type={type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={cn(
              "h-auto w-full pl-9 pr-9 py-2.5 bg-muted/30 border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-0 transition-all",
              className,
            )}
            {...props}
          />
          {value && (
            <button
              type="button"
              aria-label={clearLabel ?? `Clear ${label.toLowerCase()}`}
              onClick={handleClear}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";

export { SearchInput };
