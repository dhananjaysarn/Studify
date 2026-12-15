import type { ReactNode, ButtonHTMLAttributes } from "react";

export function ProgressBar({
  value,
  tone = "indigo",
}: {
  value: number;
  tone?: "indigo" | "emerald" | "amber" | "violet";
}) {
  const colors = {
    indigo: "bg-[var(--color-primary)]",
    emerald: "bg-[var(--color-success)]",
    amber: "bg-[var(--color-warning)]",
    violet: "bg-[var(--color-primary)]",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, Math.round(value)))} aria-label={`${Math.round(value)}% complete`}>
      <div
        className={`h-full rounded-full transition-all duration-700 ${colors[tone]}`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-4">
      <div>
        <p className="text-xs font-medium tracking-wide text-[var(--color-text-muted)]">{eyebrow}</p>
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-[var(--color-text)]">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary: "bg-[var(--color-primary)] text-[var(--color-surface)] hover:bg-[var(--color-primary-dark)] shadow-sm",
    secondary: "border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]",
    ghost: "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-soft)]",
    danger: "bg-[var(--color-danger)] text-[var(--color-surface)] hover:bg-[var(--color-danger)]",
  };
  const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-5 py-2.5 text-sm" };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: ReactNode;
  tone?: "slate" | "indigo" | "emerald" | "amber" | "red" | "violet";
}) {
  const tones = {
    slate: "bg-[var(--color-surface-soft)] text-[var(--color-text-secondary)]",
    indigo: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
    emerald: "bg-[var(--color-success-soft)] text-[var(--color-success)]",
    amber: "bg-[var(--color-warning-soft)] text-[var(--color-warning)]",
    red: "bg-[var(--color-danger-soft)] text-[var(--color-danger)]",
    violet: "bg-[var(--color-primary-soft)] text-[var(--color-primary)]",
  };
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-1 text-[11px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-soft)]/50 p-8 text-center">
      <p className="font-medium text-[var(--color-text)]">{title}</p>
      {description && <p className="mt-1 text-sm text-[var(--color-text-secondary)]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function EligibilityBadge({ match }: { match: string }) {
  const tone =
    match === "Likely Match" ? "emerald" :
    match === "Potential Match" ? "indigo" :
    match === "Missing Requirement" ? "amber" : "slate";
  return <Badge tone={tone}>{match}</Badge>;
}

export function openExternalUrl(url: string | undefined) {
  if (url) {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
