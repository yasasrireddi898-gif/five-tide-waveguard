import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";

import { PageHeader, Panel } from "@/components/panel";
import { useSimulation } from "@/components/simulation-context";
import { WaveformChart } from "@/components/waveform-chart";
import { CONDITIONS, getCondition, isConditionId } from "@/lib/conditions";
import { fmt, signed, simulate, type ConditionId } from "@/lib/dsp";

const TITLE = "Waveform Comparison — WaveGuard";
const DESCRIPTION =
  "Overlay a sag, swell, harmonic or noisy waveform on the normal reference and compare RMS voltage, peak voltage and THD side by side.";

export const Route = createFileRoute("/comparison")({
  validateSearch: (search: Record<string, unknown>): { with?: string } => {
    const value = search["with"];
    return typeof value === "string" ? { with: value } : {};
  },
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
  component: Comparison,
});

const OPTIONS = CONDITIONS.filter((c) => c.id !== "normal");

function Comparison() {
  const { params, reference } = useSimulation();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const fallback: ConditionId = params.condition === "normal" ? "sag" : params.condition;
  const selected: ConditionId =
    isConditionId(search.with) && search.with !== "normal" ? search.with : fallback;
  const info = getCondition(selected);
  const disturbed = useMemo(() => simulate({ ...params, condition: selected }), [params, selected]);

  const a = reference.metrics;
  const b = disturbed.metrics;
  const rows = [
    { name: "RMS voltage", unit: "V", ref: a.rms, dis: b.rms, digits: 2 },
    { name: "Peak voltage", unit: "V", ref: a.peak, dis: b.peak, digits: 2 },
    { name: "THD", unit: "%", ref: a.thd ?? 0, dis: b.thd ?? 0, digits: 2 },
  ];

  return (
    <div>
      <PageHeader eyebrow="Section 3" title="Waveform Comparison">
        Pick a disturbance to place it on top of the normal waveform. Both use the current
        simulator settings: {fmt(params.vrms, 0)} V, {fmt(params.frequency, 1)} Hz,{" "}
        {fmt(params.durationMs, 0)} ms.
      </PageHeader>

      <div
        role="radiogroup"
        aria-label="Comparison"
        className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {OPTIONS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === selected}
            onClick={() => navigate({ to: ".", search: { with: c.id }, replace: true })}
            className="rounded-2xl border bg-card p-4 text-left shadow-panel transition-colors hover:border-primary/50 aria-checked:border-primary aria-checked:bg-accent"
          >
            <span className="text-xs text-muted-foreground">Normal waveform versus</span>
            <span className="mt-1 block font-display font-semibold">{c.label}</span>
          </button>
        ))}
      </div>

      <div className="space-y-6">
        <Panel title={`Normal waveform vs ${info.label.toLowerCase()}`} description={info.model}>
          <WaveformChart
            height={420}
            timeMs={disturbed.waveform.timeMs}
            event={disturbed.waveform.event}
            eventLabel={`${info.short} window`}
            ariaLabel={`Normal waveform compared with ${info.label}`}
            series={[
              {
                key: "reference",
                label: "Normal waveform",
                color: "var(--wave-reference)",
                volts: reference.waveform.volts,
                dashed: true,
              },
              {
                key: "disturbed",
                label: info.label,
                color: "var(--wave-signal)",
                volts: disturbed.waveform.volts,
              },
            ]}
          />
        </Panel>

        <Panel
          title="Differences"
          description="Each value is calculated from the samples of the two waveforms above."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-3 pr-4 font-medium">
                    Measurement
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-medium">
                    Normal
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-medium">
                    {info.short}
                  </th>
                  <th scope="col" className="py-3 pr-4 text-right font-medium">
                    Difference
                  </th>
                  <th scope="col" className="py-3 text-right font-medium">
                    Change
                  </th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {rows.map((r) => {
                  const diff = r.dis - r.ref;
                  const isThd = r.unit === "%";
                  return (
                    <tr key={r.name} className="border-b last:border-0" data-testid={`row-${r.name}`}>
                      <th scope="row" className="py-3.5 pr-4 text-left font-sans font-medium">
                        {r.name}
                      </th>
                      <td className="py-3.5 pr-4 text-right">
                        {fmt(r.ref, r.digits)} {r.unit}
                      </td>
                      <td className="py-3.5 pr-4 text-right text-wave-signal">
                        {fmt(r.dis, r.digits)} {r.unit}
                      </td>
                      <td className="py-3.5 pr-4 text-right">
                        {signed(diff, r.digits)} {isThd ? "points" : r.unit}
                      </td>
                      <td className="py-3.5 text-right text-muted-foreground">
                        {isThd || r.ref === 0 ? "—" : `${signed((diff / r.ref) * 100, 1)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {disturbed.waveform.event ? (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              The RMS above covers the whole record, including the normal cycles before and after
              the event. Inside the highlighted window the per-cycle RMS is{" "}
              <span className="font-mono text-foreground">
                {fmt(selected === "sag" ? b.minCycleRms : b.maxCycleRms, 1)} V
              </span>
              .
            </p>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
