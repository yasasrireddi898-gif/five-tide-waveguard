import { MODEL, type ConditionId } from "./dsp";

export interface ConditionInfo {
  id: ConditionId;
  letter: string;
  label: string;
  short: string;
  model: string;
  explanation: string;
  effects: string[];
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export const CONDITIONS: ConditionInfo[] = [
  {
    id: "normal",
    letter: "A",
    label: "Normal waveform",
    short: "Normal",
    model: "A clean sine wave at the nominal voltage and frequency.",
    explanation:
      "This is the reference: a smooth sine wave that rises and falls evenly. Every other condition is judged against it.",
    effects: ["Equipment receives the voltage it was designed for and runs as intended."],
  },
  {
    id: "sag",
    letter: "B",
    label: "Voltage sag",
    short: "Sag",
    model: `Amplitude drops to ${pct(MODEL.sagFactor)} of nominal for the middle cycles, then recovers.`,
    explanation:
      "A sag is a short dip in voltage, often caused by a large motor starting or a fault elsewhere on the network. The wave keeps its shape but gets shorter for a few cycles.",
    effects: [
      "Lights dim or flicker for a moment.",
      "Computers, PLCs and drives may reset or trip offline.",
      "Motors lose torque and slow down; contactors can drop out.",
    ],
  },
  {
    id: "swell",
    letter: "C",
    label: "Voltage swell",
    short: "Swell",
    model: `Amplitude rises to ${pct(MODEL.swellFactor)} of nominal for the middle cycles, then returns.`,
    explanation:
      "A swell is a short rise in voltage, for example when a large load is suddenly switched off. The wave keeps its shape but gets taller for a few cycles.",
    effects: [
      "Insulation and electronic components are stressed by the higher peak.",
      "Power supplies and lamps run hotter and can fail earlier.",
      "Surge protectors and over-voltage relays may operate.",
    ],
  },
  {
    id: "harmonics",
    letter: "D",
    label: "Harmonic distortion",
    short: "Harmonics",
    model: `Fundamental plus a ${pct(MODEL.thirdHarmonic)} third harmonic and a ${pct(MODEL.fifthHarmonic)} fifth harmonic.`,
    explanation:
      "Harmonics are extra sine waves at whole multiples of the supply frequency, produced by non-linear loads such as rectifiers and LED drivers. Added to the fundamental they bend the smooth sine into a dented or flattened shape.",
    effects: [
      "Transformers, cables and neutral conductors heat up more than expected.",
      "Capacitor banks can resonate and overload.",
      "Sensitive electronics and meters may misbehave or read incorrectly.",
    ],
  },
  {
    id: "noise",
    letter: "E",
    label: "Electrical noise",
    short: "Noise",
    model: `Random variations with a standard deviation of ${pct(MODEL.noiseSigma)} of the nominal RMS voltage added to every sample.`,
    explanation:
      "Noise is small, random, high-frequency variation riding on top of the supply, picked up from switching devices, arcing contacts or nearby interference. The wave looks fuzzy instead of smooth.",
    effects: [
      "Communication and control signals can be corrupted.",
      "Audio and measurement equipment pick up hum or jitter.",
      "Heavier loads are usually unaffected, but sensitive electronics may glitch.",
    ],
  },
];

export function getCondition(id: ConditionId): ConditionInfo {
  return CONDITIONS.find((c) => c.id === id) ?? (CONDITIONS[0] as ConditionInfo);
}

export function isConditionId(value: unknown): value is ConditionId {
  return typeof value === "string" && CONDITIONS.some((c) => c.id === value);
}
