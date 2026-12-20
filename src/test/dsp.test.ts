import { describe, expect, it } from "vitest";
import { analyzeWaveform, generateWaveform, simulate, type ConditionId } from "@/lib/dsp";

const run = (condition: ConditionId, extra = {}) =>
  simulate({ vrms: 230, frequency: 50, durationMs: 200, condition, seed: 1, ...extra });

describe("waveform simulation and measurements", () => {
  it("normal: RMS equals nominal, peak is √2·Vrms, THD is zero", () => {
    const { metrics } = run("normal");
    expect(metrics.rms).toBeCloseTo(230, 6);
    expect(metrics.peak).toBeCloseTo(230 * Math.SQRT2, 6);
    expect(metrics.frequency).toBeCloseTo(50, 3);
    expect(metrics.thd).toBeLessThan(0.001);
  });

  it("sag: amplitude falls to 60% during the event without adding harmonics", () => {
    const { metrics, waveform } = run("sag");
    expect(metrics.minCycleRms).toBeCloseTo(138, 6);
    expect(metrics.maxCycleRms).toBeCloseTo(230, 6);
    expect(metrics.rms).toBeLessThan(230);
    expect(metrics.thd).toBeLessThan(0.001);
    expect(waveform.event).not.toBeNull();
  });

  it("swell: amplitude rises to 130% during the event", () => {
    const { metrics } = run("swell");
    expect(metrics.peak).toBeCloseTo(230 * Math.SQRT2 * 1.3, 6);
    expect(metrics.maxCycleRms).toBeCloseTo(299, 6);
    expect(metrics.rms).toBeGreaterThan(230);
  });

  it("harmonics: 20% third + 10% fifth gives THD of √(0.2²+0.1²) = 22.36%", () => {
    const { metrics } = run("harmonics");
    expect(metrics.thd).toBeCloseTo(22.3607, 3);
    expect(metrics.harmonics.find((h) => h.order === 3)?.percent).toBeCloseTo(20, 4);
    expect(metrics.harmonics.find((h) => h.order === 5)?.percent).toBeCloseTo(10, 4);
    expect(metrics.rms).toBeCloseTo(230 * Math.sqrt(1.05), 4);
    expect(metrics.frequency).toBeCloseTo(50, 3);
  });

  it("noise: small random variation, frequency still found, low THD", () => {
    const { metrics } = run("noise");
    const clean = run("normal").waveform.volts;
    const noisy = run("noise").waveform.volts;
    expect(noisy.some((v, i) => v !== clean[i])).toBe(true);
    expect(Math.abs(metrics.rms - 230)).toBeLessThan(3);
    expect(Math.abs((metrics.frequency ?? 0) - 50)).toBeLessThan(0.5);
    expect(metrics.thd).toBeGreaterThan(0);
    expect(metrics.thd).toBeLessThan(5);
    expect(run("noise", { seed: 2 }).waveform.volts).not.toEqual(noisy);
  });

  it("measures the frequency from the samples, at any supported setting", () => {
    for (const frequency of [45, 50, 60, 65]) {
      for (const durationMs of [60, 137, 400]) {
        const { metrics } = run("normal", { frequency, durationMs });
        expect(metrics.frequency).toBeCloseTo(frequency, 2);
        expect(metrics.rms).toBeCloseTo(230, 4);
      }
    }
  });

  it("RMS follows sqrt(mean(v²)) on arbitrary samples", () => {
    const w = generateWaveform({ vrms: 120, frequency: 60, durationMs: 100, condition: "normal", seed: 1 });
    const direct = Math.sqrt(w.volts.reduce((s, v) => s + v * v, 0) / w.volts.length);
    expect(analyzeWaveform(w.volts, w.sampleRate).rms).toBeCloseTo(direct, 6);
  });

  const ALL: ConditionId[] = ["normal", "sag", "swell", "harmonics", "noise"];

  it("every condition produces its own set of samples", () => {
    const sets = ALL.map((c) => run(c).waveform.volts);
    for (let i = 0; i < sets.length; i++) {
      for (let j = i + 1; j < sets.length; j++) expect(sets[i]).not.toEqual(sets[j]);
    }
  });

  it("RMS and peak match an independent calculation on the samples, for every condition", () => {
    for (const condition of ALL) {
      const { metrics, waveform } = run(condition);
      const used = waveform.volts.slice(0, metrics.wholeCycles * 64);
      const rms = Math.sqrt(used.reduce((sum, v) => sum + v * v, 0) / used.length);
      const peak = waveform.volts.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
      expect(metrics.rms).toBeCloseTo(rms, 6);
      expect(metrics.peak).toBeCloseTo(peak, 9);
    }
  });

  it("sag lowers the RMS voltage and swell raises it", () => {
    const normal = run("normal").metrics.rms;
    expect(run("sag").metrics.rms).toBeLessThan(normal - 10);
    expect(run("swell").metrics.rms).toBeGreaterThan(normal + 10);
  });

  it("THD grows with the size of the harmonics and equals √(ΣVh²)/V1", () => {
    const sampleRate = 50 * 64;
    const wave = (third: number, seventh: number) =>
      Array.from({ length: 640 }, (_, i) => {
        const t = (2 * Math.PI * i) / 64;
        return 100 * (Math.sin(t) + third * Math.sin(3 * t + 0.4) + seventh * Math.cos(7 * t));
      });
    const thd = (third: number, seventh: number) =>
      analyzeWaveform(wave(third, seventh), sampleRate).thd ?? NaN;
    expect(thd(0, 0)).toBeLessThan(1e-6);
    expect(thd(0.05, 0)).toBeCloseTo(5, 6);
    expect(thd(0.1, 0)).toBeCloseTo(10, 6);
    expect(thd(0.3, 0.4)).toBeCloseTo(50, 6);
  });

  it("a clean sine stays at 0% THD and nominal RMS when the record ends mid-cycle", () => {
    for (const frequency of [45, 47.3, 50, 55.5, 60, 65]) {
      for (let durationMs = 60; durationMs <= 400; durationMs += 7) {
        const { metrics } = run("normal", { frequency, durationMs });
        expect(metrics.thd).toBeLessThan(1e-6);
        expect(metrics.rms).toBeCloseTo(230, 6);
        expect(run("harmonics", { frequency, durationMs }).metrics.thd).toBeCloseTo(22.3607, 3);
      }
    }
  });

  it("frequency stays within 0.25 Hz under noise, for any seed", () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const durationMs of [60, 100, 400]) {
        const { metrics } = run("noise", { seed, durationMs });
        expect(Math.abs((metrics.frequency ?? 0) - 50)).toBeLessThan(0.25);
      }
    }
  });
});
