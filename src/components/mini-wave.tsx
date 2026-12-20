import { useMemo } from "react";

import { generateWaveform, type ConditionId } from "@/lib/dsp";

/** Small generated waveform illustration (real samples from the simulator, scaled to fit). */
export function MiniWave({
  condition,
  marker,
  label,
}: {
  condition: ConditionId;
  marker?: "rms" | "peak" | "period";
  label: string;
}) {
  const path = useMemo(() => {
    const w = generateWaveform({
      vrms: Math.SQRT1_2,
      frequency: 50,
      durationMs: marker ? 40 : 100,
      condition,
      seed: 5,
    });
    const end = w.timeMs[w.timeMs.length - 1] ?? 1;
    return w.volts
      .map((v, i) => {
        const x = ((w.timeMs[i] ?? 0) / end) * 300;
        const y = 50 - (v / 1.45) * 44;
        return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join("");
  }, [condition, marker]);

  const level = marker === "rms" ? Math.SQRT1_2 : 1;
  const y = 50 - (level / 1.45) * 44;

  return (
    <svg
      viewBox="0 0 300 100"
      role="img"
      aria-label={label}
      className="h-24 w-full rounded-lg bg-background/60"
      preserveAspectRatio="none"
    >
      <line x1="0" x2="300" y1="50" y2="50" stroke="var(--wave-grid)" strokeWidth="1" />
      {marker === "rms" || marker === "peak" ? (
        <line
          x1="0"
          x2="300"
          y1={y}
          y2={y}
          stroke="var(--warning)"
          strokeWidth="1.5"
          strokeDasharray="5 4"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      {marker === "period" ? (
        <path
          d="M0 92V84M0 88H150M150 92V84"
          stroke="var(--warning)"
          strokeWidth="1.5"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      ) : null}
      <path
        d={path}
        fill="none"
        stroke="var(--wave-signal)"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
