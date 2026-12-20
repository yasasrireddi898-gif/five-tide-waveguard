import { Play, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CONDITIONS, isConditionId } from "@/lib/conditions";
import { LIMITS, fmt } from "@/lib/dsp";

import { useSimulation, type InputField } from "./simulation-context";

const FIELDS: { field: InputField; label: string; unit: string; step: string }[] = [
  { field: "vrms", label: "Nominal RMS voltage", unit: "V", step: "1" },
  { field: "frequency", label: "Supply frequency", unit: "Hz", step: "0.1" },
  { field: "durationMs", label: "Simulation duration", unit: "ms", step: "10" },
];

export function ConditionSelect({ id = "condition" }: { id?: string }) {
  const { params, setCondition } = useSimulation();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Disturbance selection</Label>
      <Select
        value={params.condition}
        onValueChange={(v) => {
          if (isConditionId(v)) setCondition(v);
        }}
      >
        <SelectTrigger id={id} className="h-10 w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CONDITIONS.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.letter}. {c.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function SimulationControls() {
  const sim = useSimulation();
  const { inputs, errors, hasErrors, pending, params, waveform, runCount } = sim;

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        sim.run();
      }}
    >
      <ConditionSelect />

      {FIELDS.map(({ field, label, unit, step }) => {
        const error = errors[field];
        const { min, max } = LIMITS[field];
        return (
          <div key={field} className="space-y-2">
            <Label htmlFor={field}>
              {label} <span className="text-muted-foreground">({unit})</span>
            </Label>
            <Input
              id={field}
              type="number"
              inputMode="decimal"
              step={step}
              min={min}
              max={max}
              value={inputs[field]}
              onChange={(e) => sim.setInput(field, e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${field}-help`}
              className={`h-10 font-mono ${error ? "border-destructive" : ""}`}
            />
            <p
              id={`${field}-help`}
              role={error ? "alert" : undefined}
              className={`text-xs ${error ? "text-destructive" : "text-muted-foreground"}`}
            >
              {error ?? `Allowed range: ${min}–${max} ${unit}`}
            </p>
          </div>
        );
      })}

      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" disabled={hasErrors} className="h-10 shadow-glow">
          <Play aria-hidden="true" /> Run Simulation
        </Button>
        <Button type="button" variant="outline" className="h-10" onClick={sim.reset}>
          <RotateCcw aria-hidden="true" /> Reset
        </Button>
      </div>

      <p role="status" className="rounded-lg bg-muted/60 p-3 text-xs leading-relaxed">
        {hasErrors ? (
          <span className="text-destructive">
            Fix the highlighted settings to run a new simulation. The graph still shows the last
            valid run.
          </span>
        ) : pending ? (
          <span className="text-warning">
            Settings changed. Press Run Simulation to apply them.
          </span>
        ) : (
          <span className="text-muted-foreground">
            Run #{runCount}: {fmt(waveform.volts.length, 0)} samples at{" "}
            {fmt(waveform.sampleRate, 0)} samples/s — {fmt(params.vrms, 0)} V, {fmt(params.frequency, 1)}{" "}
            Hz, {fmt(params.durationMs, 0)} ms.
          </span>
        )}
      </p>
    </form>
  );
}
