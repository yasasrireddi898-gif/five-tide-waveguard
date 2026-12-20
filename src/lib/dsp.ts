// Pure signal generation and measurement for WaveGuard. No DOM, no randomness at module scope.

export type ConditionId = "normal" | "sag" | "swell" | "harmonics" | "noise";

export interface SimParams {
  vrms: number;
  frequency: number;
  durationMs: number;
  condition: ConditionId;
  seed: number;
}

export const SAMPLES_PER_CYCLE = 64;

/** Fixed disturbance model used by the simulator (per unit of the nominal waveform). */
export const MODEL = {
  sagFactor: 0.6,
  swellFactor: 1.3,
  thirdHarmonic: 0.2,
  fifthHarmonic: 0.1,
  noiseSigma: 0.04,
} as const;

export const LIMITS = {
  vrms: { min: 50, max: 500 },
  frequency: { min: 45, max: 65 },
  durationMs: { min: 60, max: 400 },
} as const;

export interface Waveform {
  params: SimParams;
  sampleRate: number;
  timeMs: number[];
  volts: number[];
  /** Time window of the sag or swell event, when there is one. */
  event: { startMs: number; endMs: number } | null;
}

export interface Harmonic {
  order: number;
  amplitude: number;
  percent: number;
}

export interface Metrics {
  rms: number;
  peak: number;
  frequency: number | null;
  thd: number | null;
  harmonics: Harmonic[];
  cycleRms: number[];
  minCycleRms: number;
  maxCycleRms: number;
  crestFactor: number;
  /** Everything that is not the fundamental (harmonics + noise), as % of the fundamental. */
  residualPct: number | null;
  wholeCycles: number;
  sampleCount: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rand: () => number) {
  const u = Math.max(rand(), 1e-12);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function generateWaveform(params: SimParams): Waveform {
  const { vrms, frequency, durationMs, condition, seed } = params;
  const sampleRate = frequency * SAMPLES_PER_CYCLE;
  const count = Math.max(2, Math.round((durationMs / 1000) * sampleRate));
  const peak = vrms * Math.SQRT2;
  const totalCycles = Math.floor(count / SAMPLES_PER_CYCLE);
  const eventStart = Math.max(1, Math.round(totalCycles * 0.3));
  const eventEnd = Math.max(eventStart + 1, Math.round(totalCycles * 0.7));
  const hasEvent = condition === "sag" || condition === "swell";
  const factor = condition === "sag" ? MODEL.sagFactor : MODEL.swellFactor;
  const rand = mulberry32(seed * 7919 + 17);

  const timeMs: number[] = [];
  const volts: number[] = [];
  for (let i = 0; i < count; i++) {
    const theta = (2 * Math.PI * i) / SAMPLES_PER_CYCLE;
    let v = peak * Math.sin(theta);
    if (hasEvent) {
      const cycle = Math.floor(i / SAMPLES_PER_CYCLE);
      if (cycle >= eventStart && cycle < eventEnd) v *= factor;
    } else if (condition === "harmonics") {
      v +=
        peak * MODEL.thirdHarmonic * Math.sin(3 * theta) +
        peak * MODEL.fifthHarmonic * Math.sin(5 * theta);
    } else if (condition === "noise") {
      v += vrms * MODEL.noiseSigma * gaussian(rand);
    }
    timeMs.push((i / sampleRate) * 1000);
    volts.push(v);
  }

  const cycleMs = 1000 / frequency;
  return {
    params,
    sampleRate,
    timeMs,
    volts,
    event: hasEvent ? { startMs: eventStart * cycleMs, endMs: eventEnd * cycleMs } : null,
  };
}

function rmsOf(v: number[], from: number, to: number) {
  let sum = 0;
  for (let i = from; i < to; i++) {
    const x = v[i] ?? 0;
    sum += x * x;
  }
  return to > from ? Math.sqrt(sum / (to - from)) : 0;
}

/**
 * Fundamental frequency from the timing of the zero crossings. Rising and falling crossings are
 * both used (with hysteresis so noise is not double counted) and a least-squares line is fitted
 * through their times, which is steadier under noise than timing only the first and last one.
 */
export function estimateFrequency(v: number[], sampleRate: number): number | null {
  let peak = 0;
  for (const x of v) peak = Math.max(peak, Math.abs(x));
  if (peak === 0) return null;
  const threshold = 0.1 * peak;
  const crossings: number[] = [];
  // -1: last seen clearly negative, 1: clearly positive, 0: not yet known.
  let side = 0;
  for (let i = 1; i < v.length; i++) {
    const a = v[i - 1] ?? 0;
    const b = v[i] ?? 0;
    if (a < -threshold) side = -1;
    else if (a > threshold) side = 1;
    if ((side === -1 && a < 0 && b >= 0) || (side === 1 && a > 0 && b <= 0)) {
      crossings.push((i - 1 + a / (a - b)) / sampleRate);
      side = 0;
    }
  }
  const count = crossings.length;
  if (count < 3) return null;
  // Slope of crossing time against crossing number = half a period.
  const meanIndex = (count - 1) / 2;
  let meanTime = 0;
  for (const t of crossings) meanTime += t / count;
  let num = 0;
  let den = 0;
  crossings.forEach((t, k) => {
    num += (k - meanIndex) * (t - meanTime);
    den += (k - meanIndex) * (k - meanIndex);
  });
  const halfPeriod = num / den;
  return halfPeriod > 0 ? 1 / (2 * halfPeriod) : null;
}

/** Amplitude of one DFT bin over the first `length` samples. */
function dftAmplitude(v: number[], length: number, bin: number) {
  let re = 0;
  let im = 0;
  const w = (2 * Math.PI * bin) / length;
  for (let n = 0; n < length; n++) {
    const x = v[n] ?? 0;
    re += x * Math.cos(w * n);
    im -= x * Math.sin(w * n);
  }
  return (2 / length) * Math.hypot(re, im);
}

export function analyzeWaveform(volts: number[], sampleRate: number): Metrics {
  const n = volts.length;
  let peak = 0;
  for (const x of volts) peak = Math.max(peak, Math.abs(x));
  const frequency = estimateFrequency(volts, sampleRate);

  // Measure over a whole number of cycles, as power-quality instruments do.
  let wholeCycles = 0;
  let window = n;
  let samplesPerCycle = 0;
  if (frequency) {
    samplesPerCycle = sampleRate / frequency;
    // Only complete cycles count: a part cycle would bias the RMS and leak into the harmonics.
    wholeCycles = Math.floor((n + 0.5) / samplesPerCycle);
    if (wholeCycles >= 1) window = Math.min(n, Math.round(wholeCycles * samplesPerCycle));
  }

  const rms = rmsOf(volts, 0, window);
  const cycleRms: number[] = [];
  for (let c = 0; c < wholeCycles; c++) {
    cycleRms.push(
      rmsOf(volts, Math.round(c * samplesPerCycle), Math.round((c + 1) * samplesPerCycle)),
    );
  }

  const harmonics: Harmonic[] = [];
  let thd: number | null = null;
  let residualPct: number | null = null;
  if (wholeCycles >= 1) {
    const maxOrder = Math.min(25, Math.floor((window / 2 - 1) / wholeCycles));
    const fundamental = dftAmplitude(volts, window, wholeCycles);
    if (fundamental > 0) {
      let sumSquares = 0;
      harmonics.push({ order: 1, amplitude: fundamental, percent: 100 });
      for (let h = 2; h <= maxOrder; h++) {
        const amplitude = dftAmplitude(volts, window, h * wholeCycles);
        sumSquares += amplitude * amplitude;
        harmonics.push({ order: h, amplitude, percent: (amplitude / fundamental) * 100 });
      }
      thd = (Math.sqrt(sumSquares) / fundamental) * 100;
      const fundamentalRms = fundamental / Math.SQRT2;
      residualPct =
        (Math.sqrt(Math.max(0, rms * rms - fundamentalRms * fundamentalRms)) / fundamentalRms) *
        100;
    }
  }

  return {
    rms,
    peak,
    frequency,
    thd,
    harmonics,
    cycleRms,
    minCycleRms: cycleRms.length ? Math.min(...cycleRms) : rms,
    maxCycleRms: cycleRms.length ? Math.max(...cycleRms) : rms,
    crestFactor: rms > 0 ? peak / rms : 0,
    residualPct,
    wholeCycles,
    sampleCount: n,
  };
}

export function simulate(params: SimParams) {
  const waveform = generateWaveform(params);
  return { waveform, metrics: analyzeWaveform(waveform.volts, waveform.sampleRate) };
}

export function fmt(value: number | null | undefined, digits = 1) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function signed(value: number, digits = 1) {
  const text = fmt(Math.abs(value), digits);
  if (Number(text.replace(/,/g, "")) === 0) return text;
  return `${value > 0 ? "+" : "−"}${text}`;
}
