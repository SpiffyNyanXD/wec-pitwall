import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export interface SeasonOption<T extends string = string> {
  value: T;
  label: string;
}

export interface SeasonFilterGroupProps<T extends string = string> {
  value: T;
  onValueChange: (value: T) => void;
  options: ReadonlyArray<T | SeasonOption<T>>;
  ariaLabel?: string;
  className?: string;
  itemClassName?: string;
}

export function SeasonFilterGroup<T extends string = string>({
  value,
  onValueChange,
  options,
  ariaLabel = "Select season",
  className,
  itemClassName,
}: SeasonFilterGroupProps<T>) {
  const normalizedOptions: ReadonlyArray<SeasonOption<T>> = options.map((option) =>
    typeof option === "string" ? { value: option, label: option } : option,
  );

  const handleValueChange = (nextValue: string) => {
    if (!nextValue) {
      return;
    }

    const matchedOption = normalizedOptions.find((option) => option.value === nextValue);
    if (matchedOption) {
      onValueChange(matchedOption.value);
    }
  };

  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={handleValueChange}
      aria-label={ariaLabel}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-0 rounded-md bg-muted p-1 text-muted-foreground",
        className,
      )}
    >
      {normalizedOptions.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(
            "h-auto whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium transition-all hover:bg-transparent hover:text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:hover:bg-background data-[state=on]:hover:text-foreground data-[state=on]:shadow-sm",
            itemClassName,
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
