import { Link } from "@tanstack/react-router";
import {
  Activity,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Info,
  LayoutDashboard,
  TriangleAlert,
} from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "./logo";

export const DISCLAIMER =
  "WaveGuard is an educational power-quality simulation platform. It uses generated data and does not measure actual electrical supply conditions. It is not a certified power-quality analyser or an electrical protection device.";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/simulator", label: "Waveform Simulator", icon: Activity },
  { to: "/comparison", label: "Waveform Comparison", icon: GitCompareArrows },
  { to: "/analysis", label: "Power Quality Analysis", icon: Gauge },
  { to: "/learn", label: "Learning Center", icon: GraduationCap },
  { to: "/about", label: "About Project", icon: Info },
] as const;

const linkBase =
  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground";
const linkActive = "bg-accent text-foreground shadow-panel [&_svg]:text-primary";

export function Disclaimer({ className = "" }: { className?: string }) {
  return (
    <div
      role="note"
      className={`grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-relaxed ${className}`}
    >
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
      <p>{DISCLAIMER}</p>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="hidden border-r bg-sidebar/80 backdrop-blur-sm lg:block">
        <div className="sticky top-0 flex h-screen flex-col gap-8 p-5">
          <Link to="/" aria-label="WaveGuard home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex flex-col gap-1">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={linkBase}
                activeProps={{ className: linkActive }}
                activeOptions={{ exact: true }}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <p className="mt-auto text-xs leading-relaxed text-muted-foreground">
            Educational simulation. All values are calculated from generated samples, not measured
            from a real supply.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md lg:hidden">
          <div className="px-4 pt-3">
            <Link to="/" aria-label="WaveGuard home">
              <Logo />
            </Link>
          </div>
          <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 py-2">
            {NAV.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={`${linkBase} shrink-0 whitespace-nowrap px-3 py-2`}
                activeProps={{ className: linkActive }}
                activeOptions={{ exact: true }}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-7xl px-4 pb-8 sm:px-6 lg:px-10">
          <Disclaimer />
        </footer>
      </div>
    </div>
  );
}
