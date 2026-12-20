import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import {
  LIMITS,
  simulate,
  type ConditionId,
  type Metrics,
  type SimParams,
  type Waveform,
} from "@/lib/dsp";

export type InputField = "vrms" | "frequency" | "durationMs";
export type Inputs = Record<InputField, string>;
export type InputErrors = Partial<Record<InputField, string>>;

export const DEFAULT_PARAMS: SimParams = {
  vrms: 230,
  frequency: 50,
  durationMs: 100,
  condition: "normal",
  seed: 1,
};

const DEFAULT_INPUTS: Inputs = { vrms: "230", frequency: "50", durationMs: "100" };

const FIELD_NAMES: Record<InputField, { name: string; unit: string }> = {
  vrms: { name: "Nominal RMS voltage", unit: "V" },
  frequency: { name: "Supply frequency", unit: "Hz" },
  durationMs: { name: "Simulation duration", unit: "ms" },
};

export function validateInputs(inputs: Inputs): InputErrors {
  const errors: InputErrors = {};
  for (const field of ["vrms", "frequency", "durationMs"] as const) {
    const raw = inputs[field].trim();
    const { name, unit } = FIELD_NAMES[field];
    const { min, max } = LIMITS[field];
    const value = Number(raw);
    if (raw === "") errors[field] = `${name} is required.`;
    else if (!Number.isFinite(value)) errors[field] = `${name} must be a number.`;
    else if (value < min || value > max)
      errors[field] = `${name} must be between ${min} and ${max} ${unit}.`;
  }
  return errors;
}

interface SimulationValue {
  inputs: Inputs;
  errors: InputErrors;
  hasErrors: boolean;
  pending: boolean;
  params: SimParams;
  runCount: number;
  waveform: Waveform;
  metrics: Metrics;
  reference: { waveform: Waveform; metrics: Metrics };
  setInput: (field: InputField, value: string) => void;
  setCondition: (condition: ConditionId) => void;
  run: () => boolean;
  reset: () => void;
}

const SimulationContext = createContext<SimulationValue | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const [inputs, setInputs] = useState<Inputs>(DEFAULT_INPUTS);
  const [params, setParams] = useState<SimParams>(DEFAULT_PARAMS);
  const [runCount, setRunCount] = useState(1);

  const errors = useMemo(() => validateInputs(inputs), [inputs]);
  const hasErrors = Object.keys(errors).length > 0;
  const pending =
    !hasErrors &&
    (Number(inputs.vrms) !== params.vrms ||
      Number(inputs.frequency) !== params.frequency ||
      Number(inputs.durationMs) !== params.durationMs);

  const result = useMemo(() => simulate(params), [params]);
  const reference = useMemo(() => simulate({ ...params, condition: "normal" }), [params]);

  const setInput = useCallback((field: InputField, value: string) => {
    setInputs((prev) => ({ ...prev, [field]: value }));
  }, []);

  const setCondition = useCallback((condition: ConditionId) => {
    setParams((prev) => ({ ...prev, condition }));
  }, []);

  const run = useCallback(() => {
    if (Object.keys(validateInputs(inputs)).length > 0) return false;
    setParams((prev) => ({
      ...prev,
      vrms: Number(inputs.vrms),
      frequency: Number(inputs.frequency),
      durationMs: Number(inputs.durationMs),
      seed: prev.seed + 1,
    }));
    setRunCount((n) => n + 1);
    return true;
  }, [inputs]);

  const reset = useCallback(() => {
    setInputs(DEFAULT_INPUTS);
    setParams(DEFAULT_PARAMS);
    setRunCount(1);
  }, []);

  const value: SimulationValue = {
    inputs,
    errors,
    hasErrors,
    pending,
    params,
    runCount,
    waveform: result.waveform,
    metrics: result.metrics,
    reference,
    setInput,
    setCondition,
    run,
    reset,
  };

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}

export function useSimulation() {
  const value = useContext(SimulationContext);
  if (!value) throw new Error("useSimulation must be used inside SimulationProvider");
  return value;
}
