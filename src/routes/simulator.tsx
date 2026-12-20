import { createFileRoute } from "@tanstack/react-router";

import { Measurements } from "@/components/measurements";
import { PageHeader, Panel } from "@/components/panel";
import { SimulationControls } from "@/components/simulation-controls";
import { useSimulation } from "@/components/simulation-context";
import { WaveformChart } from "@/components/waveform-chart";
import { explainRun } from "@/lib/analysis";
import { CONDITIONS, getCondition } from "@/lib/conditions";

const TITLE = "Waveform Simulator — WaveGuard";
const DESCRIPTION =
  "Generate normal, sag, swell, harmonic and noisy voltage waveforms with your own voltage, frequency and duration, and read the calculated measurements.";

export const Route = createFileRoute("/simulator")({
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
  component: Simulator,
});

function Simulator() {
  const { params, metrics, waveform, reference, setCondition } = useSimulation();
  const condition = getCondition(params.condition);
  const showReference = params.condition !== "normal";
  const notes = explainRun(params.condition, metrics, reference.metrics, waveform.event);

  return (
    <div>
      <PageHeader eyebrow="Section 2" title="Interactive Waveform Simulator">
        Choose one of five electrical conditions, set the supply values and run the simulation.
        The graph and every measurement below are calculated from the generated samples.
      </PageHeader>

      <div
        role="radiogroup"
        aria-label="Electrical condition"
        className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
      >
        {CONDITIONS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === params.condition}
            onClick={() => setCondition(c.id)}
            className="rounded-2xl border bg-card p-4 text-left shadow-panel transition-colors hover:border-primary/50 aria-checked:border-primary aria-checked:bg-accent"
          >
            <span className="font-mono text-xs text-primary">{c.letter}</span>
            <span className="mt-1 block font-display font-semibold">{c.label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel title="Controls" description="Numeric settings apply when you run the simulation.">
          <SimulationControls />
        </Panel>

        <div className="min-w-0 space-y-6">
          <Panel title={condition.label} description={condition.model}>
            <WaveformChart
              timeMs={waveform.timeMs}
              event={waveform.event}
              eventLabel={`${condition.short} window`}
              ariaLabel={`Simulated ${condition.label}: voltage in volts against time in milliseconds`}
              series={[
                ...(showReference
                  ? [
                      {
                        key: "reference",
                        label: "Normal reference",
                        color: "var(--wave-reference)",
                        volts: reference.waveform.volts,
                        dashed: true,
                      },
                    ]
                  : []),
                {
                  key: "signal",
                  label: condition.label,
                  color: "var(--wave-signal)",
                  volts: waveform.volts,
                },
              ]}
            />
          </Panel>

          <Measurements />

          <Panel title={`What is happening: ${condition.label.toLowerCase()}`}>
            <p className="leading-relaxed text-muted-foreground">{condition.explanation}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {condition.effects.map((effect) => (
                <li key={effect} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="mt-2 size-1.5 rounded-full bg-primary" aria-hidden="true" />
                  {effect}
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-sm font-semibold">In this run</h3>
            <dl className="mt-3 space-y-3 text-sm" data-testid="run-notes">
              {notes.map((n) => (
                <div key={n.title}>
                  <dt className="font-medium">{n.title}</dt>
                  <dd className="mt-1 leading-relaxed text-muted-foreground">{n.body}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>
    </div>
  );
}
