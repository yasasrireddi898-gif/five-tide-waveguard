import { Activity, AudioWaveform, Gauge, Zap } from "lucide-react";

import { thdLevel } from "@/lib/analysis";
import { fmt } from "@/lib/dsp";

import { MetricCard } from "./panel";
import { useSimulation } from "./simulation-context";

export function Measurements() {
  const { metrics } = useSimulation();
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] gap-4">
      <MetricCard
        label="RMS voltage"
        value={fmt(metrics.rms, 2)}
        unit="V"
        icon={Zap}
        testId="metric-rms"
        hint={`√(mean of v²) over ${metrics.wholeCycles} whole cycles`}
      />
      <MetricCard
        label="Peak voltage"
        value={fmt(metrics.peak, 2)}
        unit="V"
        icon={Activity}
        testId="metric-peak"
        hint="Largest absolute sample value"
      />
      <MetricCard
        label="Frequency"
        value={fmt(metrics.frequency, 2)}
        unit="Hz"
        icon={AudioWaveform}
        testId="metric-frequency"
        hint="From the timing of rising zero crossings"
      />
      <MetricCard
        label="Estimated THD"
        value={fmt(metrics.thd, 2)}
        unit="%"
        icon={Gauge}
        testId="metric-thd"
        hint={`${thdLevel(metrics.thd).label} — DFT, harmonics 2 to ${metrics.harmonics.length}`}
      />
    </div>
  );
}
