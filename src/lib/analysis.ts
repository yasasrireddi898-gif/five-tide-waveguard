import { getCondition } from "./conditions";
import { fmt, signed, type Metrics, type SimParams } from "./dsp";

export type Level = "ok" | "watch" | "alert";

export interface AnalysisSection {
  title: string;
  body: string;
  level: Level;
}

export function thdLevel(thd: number | null): { label: string; level: Level } {
  if (thd === null) return { label: "Not available", level: "watch" };
  if (thd < 1) return { label: "Negligible", level: "ok" };
  if (thd < 5) return { label: "Low", level: "ok" };
  if (thd < 8) return { label: "Moderate", level: "watch" };
  return { label: "High", level: "alert" };
}

/** Plain-language explanation built from the simulated condition and its measured values. */
export function buildAnalysis(
  params: SimParams,
  metrics: Metrics,
  reference: Metrics,
): AnalysisSection[] {
  const info = getCondition(params.condition);
  const peakPct = ((metrics.peak - reference.peak) / reference.peak) * 100;
  const rmsPct = ((metrics.rms - reference.rms) / reference.rms) * 100;
  const lowPct = (metrics.minCycleRms / reference.rms) * 100;
  const highPct = (metrics.maxCycleRms / reference.rms) * 100;
  const thd = metrics.thd;
  const level = thdLevel(thd);
  const significant = metrics.harmonics.filter((h) => h.order > 1 && h.percent >= 1);

  let amplitude: string;
  let amplitudeLevel: Level = "ok";
  if (params.condition === "sag") {
    amplitude = `During the sag the per-cycle RMS voltage falls to ${fmt(metrics.minCycleRms)} V, which is ${fmt(lowPct, 0)}% of the ${fmt(reference.rms)} V reference. Outside the sag the waveform still reaches its full ${fmt(metrics.peak)} V peak, so the highest peak in the record is unchanged.`;
    amplitudeLevel = lowPct < 90 ? "alert" : "watch";
  } else if (params.condition === "swell") {
    amplitude = `During the swell the peak rises to ${fmt(metrics.peak)} V, ${signed(peakPct)}% compared with the ${fmt(reference.peak)} V reference peak. The per-cycle RMS voltage reaches ${fmt(metrics.maxCycleRms)} V (${fmt(highPct, 0)}% of the reference).`;
    amplitudeLevel = highPct > 110 ? "alert" : "watch";
  } else {
    amplitude = `The peak voltage is ${fmt(metrics.peak)} V, ${signed(peakPct)}% compared with the ${fmt(reference.peak)} V reference peak. The height of the wave is the same from cycle to cycle.`;
    amplitudeLevel = Math.abs(peakPct) > 10 ? "watch" : "ok";
  }

  let shape: string;
  let shapeLevel: Level = "ok";
  if (params.condition === "harmonics") {
    shape = `The wave is no longer a smooth sine. The added harmonics dent and reshape each half cycle, giving a crest factor of ${fmt(metrics.crestFactor, 3)} instead of the 1.414 of a pure sine.`;
    shapeLevel = "alert";
  } else if (params.condition === "noise") {
    shape = `The overall sine shape is kept, but small random ripples sit on top of it. Content that is not the fundamental adds up to about ${fmt(metrics.residualPct, 1)}% of the fundamental.`;
    shapeLevel = "watch";
  } else if (params.condition === "normal") {
    shape = `The wave is a clean sine with a crest factor of ${fmt(metrics.crestFactor, 3)} (a pure sine is 1.414).`;
  } else {
    shape = `Each cycle is still a clean sine; only its height changes during the event. The step between normal and disturbed cycles is the only change in shape.`;
  }

  let rms: string;
  let rmsLevel: Level = "ok";
  if (Math.abs(rmsPct) < 0.05) {
    rms = `The RMS voltage over the whole record is ${fmt(metrics.rms)} V, the same as the reference.`;
  } else {
    rms = `The RMS voltage over the whole record is ${fmt(metrics.rms)} V, ${signed(rmsPct)}% compared with the ${fmt(reference.rms)} V reference.`;
    if (Math.abs(rmsPct) > 10) rmsLevel = "alert";
    else if (Math.abs(rmsPct) > 2) rmsLevel = "watch";
  }
  if (params.condition === "sag" || params.condition === "swell") {
    rms += ` Cycle by cycle it ranges from ${fmt(metrics.minCycleRms)} V to ${fmt(metrics.maxCycleRms)} V, which shows the event more clearly than the average does.`;
    rmsLevel = "alert";
  }

  let harmonic: string;
  if (thd === null) {
    harmonic = "THD could not be estimated because the record is shorter than one full cycle.";
  } else if (significant.length > 0) {
    const list = significant
      .map((h) => `${ordinal(h.order)} harmonic at ${fmt(h.percent)}%`)
      .join(", ");
    harmonic = `Estimated THD is ${fmt(thd, 2)}% (${level.label.toLowerCase()}). The spectrum shows the ${list} of the fundamental. Many power-quality guidelines aim to keep voltage THD below roughly 5–8%.`;
  } else if (params.condition === "noise") {
    harmonic = `Estimated THD is ${fmt(thd, 2)}% (${level.label.toLowerCase()}). Noise is random rather than harmonic, so no single harmonic stands out; this small figure is noise energy that happens to land on the harmonic frequencies.`;
  } else {
    harmonic = `Estimated THD is ${fmt(thd, 2)}% (${level.label.toLowerCase()}). No harmonic reaches 1% of the fundamental, so the waveform is essentially a single frequency.`;
  }

  return [
    {
      title: "Selected disturbance",
      body: `${info.label}. ${info.model} ${info.explanation}`,
      level: params.condition === "normal" ? "ok" : "watch",
    },
    { title: "Change in waveform amplitude", body: amplitude, level: amplitudeLevel },
    { title: "Change in waveform shape", body: shape, level: shapeLevel },
    { title: "RMS voltage variation", body: rms, level: rmsLevel },
    { title: "Harmonic distortion level", body: harmonic, level: level.level },
    {
      title: "Possible impact on equipment",
      body: info.effects.join(" "),
      level: params.condition === "normal" ? "ok" : "watch",
    },
  ];
}

function ordinal(n: number) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  const suffix = ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${suffix}`;
}
