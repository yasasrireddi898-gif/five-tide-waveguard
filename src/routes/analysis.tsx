import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Measurements } from "@/components/measurements";
import { PageHeader, Panel } from "@/components/panel";
import { ConditionSelect } from "@/components/simulation-controls";
import { useSimulation } from "@/components/simulation-context";
import { buildAnalysis, type Level } from "@/lib/analysis";
import { getCondition } from "@/lib/conditions";
import { fmt } from "@/lib/dsp";

const TITLE = "Power Quality Analysis — WaveGuard";
const DESCRIPTION =
  "A beginner-friendly explanation of the selected disturbance: amplitude and shape changes, RMS variation, harmonic level and likely effect on equipment.";

export const Route = createFileRoute("/analysis")({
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
  component: Analysis,
});

const LEVEL: Record<Level, { text: string; className: string }> = {
  ok: { text: "Normal", className: "border-success/40 bg-success/10 text-success" },
  watch: { text: "Notice", className: "border-primary/40 bg-primary/10 text-primary-glow" },
  alert: { text: "Significant", className: "border-warning/40 bg-warning/10 text-warning" },
};

const AXIS = "var(--muted-foreground)";

function Analysis() {
  const { params, metrics, reference } = useSimulation();
  const condition = getCondition(params.condition);
  const sections = useMemo(
    () => buildAnalysis(params, metrics, reference.metrics),
    [params, metrics, reference.metrics],
  );
  const spectrum = metrics.harmonics
    .filter((h) => h.order <= 11)
    .map((h) => ({ order: `${h.order}`, percent: h.percent }));

  return (
    <div>
      <PageHeader eyebrow="Section 4" title="Power Quality Analysis">
        An explanation of the current simulation, written from its calculated values. Change the
        disturbance here or adjust the supply settings in the simulator.
      </PageHeader>

      <div className="space-y-6">
        <Panel>
          <div className="grid gap-4 sm:grid-cols-[18rem_minmax(0,1fr)] sm:items-end">
            <ConditionSelect id="analysis-condition" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Analysing <span className="font-medium text-foreground">{condition.label}</span> at{" "}
              {fmt(params.vrms, 0)} V, {fmt(params.frequency, 1)} Hz over{" "}
              {fmt(params.durationMs, 0)} ms.
            </p>
          </div>
        </Panel>

        <Measurements />

        <div className="grid gap-4 lg:grid-cols-2">
          {sections.map((s) => (
            <Panel key={s.title} className="h-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold">{s.title}</h2>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${LEVEL[s.level].className}`}
                >
                  {LEVEL[s.level].text}
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </Panel>
          ))}
        </div>

        <Panel
          title="Harmonic spectrum"
          description="Size of each harmonic as a percentage of the fundamental, from the DFT of the samples."
        >
          {spectrum.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              The spectrum needs at least one full cycle. Run a longer simulation to see it.
            </p>
          ) : (
            <div
              role="img"
              aria-label="Bar chart of harmonic magnitudes by harmonic order"
              className="h-64 w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={spectrum} margin={{ top: 8, right: 12, bottom: 22, left: 12 }}>
                  <CartesianGrid stroke="var(--wave-grid)" vertical={false} />
                  <XAxis
                    dataKey="order"
                    stroke={AXIS}
                    tick={{ fill: AXIS, fontSize: 12 }}
                    label={{
                      value: "Harmonic order (1 = fundamental)",
                      position: "insideBottom",
                      offset: -14,
                      fill: AXIS,
                    }}
                  />
                  <YAxis
                    stroke={AXIS}
                    tick={{ fill: AXIS, fontSize: 12 }}
                    domain={[0, 100]}
                    label={{
                      value: "% of fundamental",
                      angle: -90,
                      position: "insideLeft",
                      fill: AXIS,
                      style: { textAnchor: "middle" },
                    }}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--accent)", fillOpacity: 0.4 }}
                    isAnimationActive={false}
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      color: "var(--popover-foreground)",
                      fontSize: 12,
                    }}
                    labelFormatter={(v: string) => `Harmonic ${v}`}
                    formatter={(v: number) => [`${fmt(v, 2)}%`, "Magnitude"]}
                  />
                  <Bar
                    dataKey="percent"
                    fill="var(--wave-signal)"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
