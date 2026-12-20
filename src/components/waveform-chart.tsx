import { useMemo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { fmt } from "@/lib/dsp";

export interface ChartSeries {
  key: string;
  label: string;
  color: string;
  volts: number[];
  dashed?: boolean;
}

const AXIS = "var(--muted-foreground)";

export function WaveformChart({
  timeMs,
  series,
  event,
  eventLabel,
  height = 380,
  ariaLabel,
}: {
  timeMs: number[];
  series: ChartSeries[];
  event?: { startMs: number; endMs: number } | null;
  eventLabel?: string;
  height?: number;
  ariaLabel: string;
}) {
  const { data, limit, ticks, end } = useMemo(() => {
    let max = 0;
    const rows = timeMs.map((t, i) => {
      const row: Record<string, number> = { t };
      for (const s of series) {
        const v = s.volts[i];
        if (v !== undefined) {
          row[s.key] = v;
          max = Math.max(max, Math.abs(v));
        }
      }
      return row;
    });
    const step = max > 400 ? 100 : max > 150 ? 50 : 25;
    const steps = Math.max(1, Math.ceil((max * 1.1) / step));
    const every = Math.ceil(steps / 4);
    const tickStep = every * step;
    const top = Math.ceil(steps / every) * tickStep;
    const tickValues: number[] = [];
    for (let v = -top; v <= top; v += tickStep) tickValues.push(v);
    return {
      data: rows,
      limit: top,
      ticks: tickValues,
      end: timeMs[timeMs.length - 1] ?? 0,
    };
  }, [timeMs, series]);

  if (data.length === 0) {
    return (
      <div
        className="grid place-items-center rounded-xl border border-dashed text-center text-sm text-muted-foreground"
        style={{ height }}
      >
        <p className="max-w-xs px-4">
          No waveform yet. Enter valid settings and press Run Simulation to generate one.
        </p>
      </div>
    );
  }

  return (
    <div role="img" aria-label={ariaLabel} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 22, left: 12 }}>
          <CartesianGrid stroke="var(--wave-grid)" />
          <XAxis
            dataKey="t"
            type="number"
            domain={[0, Math.ceil(end)]}
            tickCount={11}
            stroke={AXIS}
            tick={{ fill: AXIS, fontSize: 12 }}
            tickFormatter={(v: number) => fmt(v, 0)}
            label={{ value: "Time (ms)", position: "insideBottom", offset: -14, fill: AXIS }}
          />
          <YAxis
            domain={[-limit, limit]}
            ticks={ticks}
            stroke={AXIS}
            tick={{ fill: AXIS, fontSize: 12 }}
            tickFormatter={(v: number) => fmt(v, 0)}
            label={{
              value: "Voltage (V)",
              angle: -90,
              position: "insideLeft",
              offset: 0,
              fill: AXIS,
              style: { textAnchor: "middle" },
            }}
          />
          {event ? (
            <ReferenceArea
              x1={event.startMs}
              x2={event.endMs}
              fill="var(--warning)"
              fillOpacity={0.1}
              stroke="var(--warning)"
              strokeOpacity={0.5}
              strokeDasharray="4 4"
              label={{
                value: eventLabel ?? "Event",
                position: "insideTop",
                fill: "var(--warning)",
                fontSize: 12,
              }}
            />
          ) : null}
          <ReferenceLine
            y={0}
            stroke="var(--foreground)"
            strokeOpacity={0.7}
            strokeWidth={1.25}
            label={{ value: "0 V", position: "right", fill: AXIS, fontSize: 11 }}
          />
          <Tooltip
            isAnimationActive={false}
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              color: "var(--popover-foreground)",
              fontSize: 12,
            }}
            labelFormatter={(v: number) => `t = ${fmt(v, 2)} ms`}
            formatter={(v: number, name: string) => [`${fmt(v, 1)} V`, name]}
          />
          <Legend verticalAlign="top" height={32} wrapperStyle={{ fontSize: 13 }} />
          {series.map((s) => (
            <Line
              key={s.key}
              type="linear"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={s.dashed ? 1.5 : 2}
              {...(s.dashed ? { strokeDasharray: "6 5" } : {})}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
