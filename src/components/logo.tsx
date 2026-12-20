import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-(image:--gradient-primary) shadow-glow">
        <svg viewBox="0 0 32 32" className="size-6 text-primary-foreground" aria-hidden="true">
          <path
            d="M3 16c2-10 5.5-10 8 0s5.5 10 8 0 5.5-10 8 0c.7 3 1.6 5 2.5 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="font-display text-lg font-bold tracking-[0.14em]">WAVEGUARD</span>
    </span>
  );
}
