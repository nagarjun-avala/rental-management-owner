"use client";
import { useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const EMPTY = "__empty__";

/**
 * shadcn Select for plain HTML forms: keeps its value in a hidden input under `name`, so
 * `new FormData(form)` reads it like a native <select>. Unlike Radix items, an option may use "" as its value.
 */
export function FormSelect({
  name,
  options,
  defaultValue = "",
  value: controlled,
  onValueChange,
  placeholder,
  required,
  className,
  id,
  "aria-label": ariaLabel,
}: {
  name?: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
}) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const toRadix = (v: string) => (v === "" ? EMPTY : v);
  const hasEmptyOption = options.some((o) => o.value === "");
  return (
    <>
      <Select
        value={value === "" && !hasEmptyOption ? undefined : toRadix(value)}
        onValueChange={(v) => {
          const real = v === EMPTY ? "" : v;
          setInner(real);
          onValueChange?.(real);
        }}
      >
        <SelectTrigger id={id} aria-label={ariaLabel} aria-required={required || undefined} className={cn("w-full", className)}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value || EMPTY} value={toRadix(o.value)}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {name && <input type="hidden" name={name} value={value} />}
    </>
  );
}
