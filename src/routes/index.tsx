import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  AudioWaveform,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Layers,
  Zap,
} from "lucide-react";

import { MetricCard, Panel } from "@/components/panel";
import { useSimulation } from "@/components/simulation-context";
import { WaveformChart } from "@/components/waveform-chart";
import { CONDITIONS, getCondition } from "@/lib/conditions";
import { fmt } from "@/lib/dsp";

const TITLE = "WaveGuard — Intelligent Power Quality Analyzer";
const DESCRIPTION =
  "Simulate voltage sag, swell, harmonics and noise in your browser and watch RMS, peak, frequency and THD update from the generated samples.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const SECTIONS = [
  {
    to: "/simulator",
    title: "Waveform Simulator",
    text: "Set voltage, frequency and duration, pick a disturbance and run it.",
    icon: Activity,
  },
  {
    to: "/comparison",
    title: "Waveform Comparison",
    text: "Overlay a disturbed waveform on the normal reference and see the differences.",
    icon: GitCompareArrows,
  },
  {
    to: "/analysis",
    title: "Power Quality Analysis",
    text: "Read a plain-language explanation built from the calculated values.",
    icon: Gauge,
  },
  {
    to: "/learn",
    title: "Learning Center",
    text: "Short definitions, formulas and illustrations for every key term.",
    icon: GraduationCap,
  },
] as const;

function Dashboard() {
  const { params, metrics, waveform, setCondition } = useSimulation();
  const condition = getCondition(params.condition);

  return (
    <div className="space-y-6">
      <section className="animate-rise overflow-hidden rounded-3xl border bg-card p-6 shadow-panel sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
          ECE power systems · signal processing
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-[0.08em] sm:text-6xl">WAVEGUARD</h1>
        <p className="mt-2 font-display text-xl text-primary-glow sm:text-2xl">
          Intelligent Power Quality Analyzer
        </p>
        <p className="mt-5 max-w-2xl leading-relaxed text-muted-foreground">
          WaveGuard generates electrical waveforms in your browser, adds common power-quality
          disturbances to them, and calculates RMS voltage, peak voltage, frequency and total
          harmonic distortion directly from the samples — so you can see what each disturbance
          looks like and what it does to the numbers.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/simulator"
            className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-glow transition-colors hover:bg-primary/90"
          >
            Open the simulator <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            to="/learn"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-input px-5 text-sm font-semibold transition-colors hover:bg-accent"
          >
            Learn the basics
          </Link>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label="Simulation conditions"
          value={String(CONDITIONS.length)}
          icon={Layers}
          hint="Normal, sag, swell, harmonics, noise"
        />
        <MetricCard
          label="Selected condition"
          value={condition.short}
          icon={Activity}
          testId="dash-condition"
          hint={condition.label}
        />
        <MetricCard
          label="Current RMS voltage"
          value={fmt(metrics.rms, 1)}
          unit="V"
          icon={Zap}
          testId="dash-rms"
        />
        <MetricCard
          label="Current frequency"
          value={fmt(metrics.frequency, 1)}
          unit="Hz"
          icon={AudioWaveform}
          testId="dash-frequency"
        />
        <MetricCard
          label="Current estimated THD"
          value={fmt(metrics.thd, 2)}
          unit="%"
          icon={Gauge}
          testId="dash-thd"
        />
      </div>

      <Panel
        title="Live waveform"
        description={condition.model}
        action={
          <div role="group" aria-label="Quick condition" className="flex flex-wrap gap-1.5">
            {CONDITIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === params.condition}
                onClick={() => setCondition(c.id)}
                className="rounded-full border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {c.short}
              </button>
            ))}
          </div>
        }
      >
        <WaveformChart
          height={300}
          timeMs={waveform.timeMs}
          event={waveform.event}
          eventLabel={`${condition.short} window`}
          ariaLabel={`Simulated ${condition.label} over ${params.durationMs} milliseconds`}
          series={[
            {
              key: "signal",
              label: condition.label,
              color: "var(--wave-signal)",
              volts: waveform.volts,
            },
          ]}
        />
      </Panel>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SECTIONS.map(({ to, title, text, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group animate-rise rounded-2xl border bg-card p-5 shadow-panel transition-colors hover:border-primary/50"
          >
            <Icon className="size-5 text-primary" aria-hidden="true" />
            <h2 className="mt-4 text-base font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Open
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
