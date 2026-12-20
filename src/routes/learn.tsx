import { createFileRoute } from "@tanstack/react-router";

import { MiniWave } from "@/components/mini-wave";
import { PageHeader } from "@/components/panel";
import { MODEL, type ConditionId } from "@/lib/dsp";

const TITLE = "Learning Center — WaveGuard";
const DESCRIPTION =
  "Simple definitions, formulas and waveform illustrations for power quality, sag, swell, harmonics, noise, RMS, peak voltage, frequency and THD.";

export const Route = createFileRoute("/learn")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Learn,
});

interface Topic {
  question: string;
  definition: string;
  formula: string;
  formulaNote: string;
  condition: ConditionId;
  marker?: "rms" | "peak" | "period";
  caption: string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

const TOPICS: Topic[] = [
  {
    question: "What is power quality?",
    definition:
      "Power quality describes how close the electricity supply is to its ideal form: a smooth sine wave with steady voltage and steady frequency. The closer it is, the better equipment works.",
    formula: "v(t) = Vpeak · sin(2π · f · t)",
    formulaNote: "The ideal supply voltage at time t.",
    condition: "normal",
    caption: "An ideal sine wave",
  },
  {
    question: "What is voltage sag?",
    definition:
      "A voltage sag (or dip) is a short drop in RMS voltage, usually lasting from half a cycle to a few seconds, before the voltage returns to normal.",
    formula: "Sag depth (%) = (1 − Vsag / Vnominal) × 100",
    formulaNote: `In WaveGuard the sag falls to ${pct(MODEL.sagFactor)} of nominal, a depth of ${pct(1 - MODEL.sagFactor)}.`,
    condition: "sag",
    caption: "The middle cycles are shorter",
  },
  {
    question: "What is voltage swell?",
    definition:
      "A voltage swell is the opposite of a sag: a short rise in RMS voltage above its normal value, followed by a return to normal.",
    formula: "Swell (%) = (Vswell / Vnominal − 1) × 100",
    formulaNote: `In WaveGuard the swell rises to ${pct(MODEL.swellFactor)} of nominal, a ${pct(MODEL.swellFactor - 1)} increase.`,
    condition: "swell",
    caption: "The middle cycles are taller",
  },
  {
    question: "What are harmonics?",
    definition:
      "Harmonics are sine waves at whole multiples of the supply frequency. On a 50 Hz supply the third harmonic is 150 Hz and the fifth is 250 Hz. Added together they distort the wave.",
    formula: "v(t) = V₁·sin(ωt) + V₃·sin(3ωt) + V₅·sin(5ωt)",
    formulaNote: `WaveGuard uses V₃ = ${pct(MODEL.thirdHarmonic)} and V₅ = ${pct(MODEL.fifthHarmonic)} of V₁.`,
    condition: "harmonics",
    caption: "Fundamental plus 3rd and 5th harmonics",
  },
  {
    question: "What is electrical noise?",
    definition:
      "Electrical noise is unwanted, random, usually high-frequency variation added on top of the supply voltage. Unlike harmonics it does not repeat in a regular pattern.",
    formula: "v(t) = Vpeak · sin(ωt) + n(t)",
    formulaNote: "n(t) is a small random value that is different for every sample.",
    condition: "noise",
    caption: "A sine wave with random ripples",
  },
  {
    question: "What is RMS voltage?",
    definition:
      "RMS (root mean square) voltage is the steady DC voltage that would deliver the same heating power. It is the value normally quoted for a supply, such as 230 V.",
    formula: "Vrms = √[(1/N) × Σ(vᵢ²)]",
    formulaNote: "For a pure sine wave this equals Vpeak ÷ √2, about 0.707 × Vpeak.",
    condition: "normal",
    marker: "rms",
    caption: "Dashed line: the RMS level",
  },
  {
    question: "What is peak voltage?",
    definition:
      "Peak voltage is the highest instantaneous value the waveform reaches, measured from zero. It decides how much voltage insulation and components must withstand.",
    formula: "Vpeak = max |vᵢ|",
    formulaNote: "For a pure sine wave Vpeak = √2 × Vrms, so 230 V RMS peaks at about 325 V.",
    condition: "normal",
    marker: "peak",
    caption: "Dashed line: the peak level",
  },
  {
    question: "What is frequency?",
    definition:
      "Frequency is the number of complete cycles the waveform makes each second, measured in hertz (Hz). Mains supplies run at 50 Hz or 60 Hz depending on the country.",
    formula: "f = 1 / T",
    formulaNote: "T is the time for one cycle: 20 ms at 50 Hz, about 16.7 ms at 60 Hz.",
    condition: "normal",
    marker: "period",
    caption: "The bracket marks one period, T",
  },
  {
    question: "What is THD?",
    definition:
      "Total harmonic distortion (THD) is a single percentage that says how much harmonic content a waveform contains compared with its fundamental. A pure sine wave has 0% THD.",
    formula: "THD (%) = √(V₂² + V₃² + V₄² + …) / V₁ × 100",
    formulaNote: "V₁ is the fundamental; V₂, V₃, … are the harmonic amplitudes found with a DFT.",
    condition: "harmonics",
    caption: "A distorted wave has a higher THD",
  },
];

function Learn() {
  return (
    <div>
      <PageHeader eyebrow="Section 5" title="Learning Center">
        Nine short answers to the questions that come up first when studying power quality. Each
        illustration is drawn from the same generated samples the simulator uses.
      </PageHeader>

      <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {TOPICS.map((t, i) => (
          <article
            key={t.question}
            className="flex animate-rise flex-col rounded-2xl border bg-card p-5 shadow-panel sm:p-6"
          >
            <p className="font-mono text-xs text-primary">{String(i + 1).padStart(2, "0")}</p>
            <h2 className="mt-1 text-lg font-semibold">{t.question}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.definition}</p>
            <div className="mt-4 rounded-lg border border-primary/30 bg-primary/10 px-4 py-3">
              <p className="overflow-x-auto font-mono text-sm whitespace-nowrap">{t.formula}</p>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.formulaNote}</p>
            <figure className="mt-auto pt-5">
              <MiniWave condition={t.condition} label={t.caption} {...(t.marker ? { marker: t.marker } : {})} />
              <figcaption className="mt-2 text-xs text-muted-foreground">{t.caption}</figcaption>
            </figure>
          </article>
        ))}
      </div>
    </div>
  );
}
