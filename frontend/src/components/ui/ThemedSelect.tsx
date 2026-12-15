import { Children, isValidElement, useEffect, useId, useRef, useState } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

type OptionProps = {
  value?: string | number;
  disabled?: boolean;
  children?: ReactNode;
};

type SelectValueChange = (event: { target: { value: string } }) => void;

type ThemedSelectProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "onChange" | "value"
> & {
  children: ReactNode;
  value?: string | number;
  defaultValue?: string | number;
  onChange?: SelectValueChange;
};

function optionText(children: ReactNode): string {
  return Children.toArray(children)
    .map((child) => {
      if (typeof child === "string" || typeof child === "number") return String(child);
      if (isValidElement<{ children?: ReactNode }>(child)) return optionText(child.props.children);
      return "";
    })
    .join("");
}

export default function ThemedSelect({
  children,
  value,
  defaultValue,
  onChange,
  className = "",
  disabled = false,
  name,
  ...buttonProps
}: ThemedSelectProps) {
  const options = Children.toArray(children).flatMap((child) => {
    if (!isValidElement<OptionProps>(child) || child.type !== "option") return [];
    const label = child.props.children;
    return [{
      value: String(child.props.value ?? optionText(label)),
      label,
      disabled: child.props.disabled ?? false,
    }];
  });
  const [uncontrolledValue, setUncontrolledValue] = useState(
    String(defaultValue ?? value ?? "")
  );
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const selectedValue = String(value ?? uncontrolledValue);
  const selectedOption = options.find((option) => option.value === selectedValue);
  const selectedText = selectedOption ? optionText(selectedOption.label) : "";

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function choose(valueToSet: string) {
    if (value === undefined) setUncontrolledValue(valueToSet);
    onChange?.({ target: { value: valueToSet } });
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={wrapperRef} className="relative inline-flex min-w-0 max-w-full">
      {name && <input type="hidden" name={name} value={selectedValue} disabled={disabled} />}
      <button
        {...buttonProps}
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={buttonProps["aria-label"] ?? (selectedText || "Choose an option")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
            window.requestAnimationFrame(() => {
              const items = menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)');
              if (!items?.length) return;
              (event.key === "ArrowUp" ? items[items.length - 1] : items[0]).focus();
            });
          }
        }}
        className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/20 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
        style={{
          backgroundColor: "var(--color-surface)",
          borderColor: "var(--color-border)",
          borderRadius: 14,
          color: "var(--color-text)",
        }}
      >
        <span className="min-w-0 truncate">{selectedOption ? selectedOption.label : "Choose an option"}</span>
        <ChevronDown size={14} className={`shrink-0 text-[var(--color-primary)] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="listbox"
          aria-label={buttonProps["aria-label"] || "Choose an option"}
          className="absolute left-0 top-full z-[80] mt-2 max-h-64 min-w-full w-max max-w-[min(90vw,24rem)] overflow-y-auto rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-[0_16px_38px_rgba(73,50,38,.14)]"
        >
          {options.map((option) => {
            const selected = option.value === selectedValue;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                disabled={option.disabled}
                onClick={() => choose(option.value)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  selected
                    ? "bg-[var(--color-primary-soft)] text-[var(--color-primary-dark)]"
                    : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)] hover:text-[var(--color-text)]"
                }`}
              >
                <span>{option.label}</span>
                {selected && <Check size={14} className="shrink-0 text-[var(--color-primary)]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
