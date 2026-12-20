import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 animate-rise lg:mb-8">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">{eyebrow}</p>
      <h1 className="mt-2 text-3xl font-bold text-balance sm:text-4xl">{title}</h1>
      {children ? (
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{children}</p>
      ) : null}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  className,
  children,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={cn("animate-rise rounded-2xl border bg-card p-5 shadow-panel sm:p-6", className)}
    >
      {title ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{title}</h2>
            {description ? (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function MetricCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  testId,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  icon?: LucideIcon;
  testId?: string;
}) {
  return (
    <div className="animate-rise rounded-2xl border bg-card p-5 shadow-panel transition-colors hover:border-primary/40">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {Icon ? <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" /> : null}
      </div>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span
          data-testid={testId}
          className="font-mono text-2xl font-medium tabular-nums sm:text-[1.7rem]"
        >
          {value}
        </span>
        {unit ? <span className="text-sm text-muted-foreground">{unit}</span> : null}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
