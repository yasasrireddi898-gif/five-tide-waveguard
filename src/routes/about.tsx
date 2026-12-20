import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Leaf, Lightbulb, Users } from "lucide-react";

import { Disclaimer } from "@/components/app-shell";
import { PageHeader, Panel } from "@/components/panel";

const TITLE = "About the Project — WaveGuard";
const DESCRIPTION =
  "Project information, target users, and the environmental and social contribution of WaveGuard, an educational power-quality simulation platform.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const INFO = [
  { term: "Project name", value: "WaveGuard" },
  {
    term: "Project category",
    value: "Electrical Engineering / Power Systems / Signal Processing",
  },
  {
    term: "Technology",
    value: "Web Development, JavaScript, Data Visualization and Digital Signal Processing.",
  },
];

const USERS = [
  "ECE students.",
  "Engineering educators.",
  "Electrical engineering beginners.",
  "People interested in understanding power quality.",
];

const IMPACT = [
  {
    icon: Lightbulb,
    title: "Awareness of power quality",
    text: "Promotes awareness of electrical power quality by making invisible disturbances visible.",
  },
  {
    icon: BookOpen,
    title: "Understanding disturbances",
    text: "Helps students understand electrical disturbances by changing one thing at a time and watching the result.",
  },
  {
    icon: Leaf,
    title: "Energy-efficiency awareness",
    text: "Encourages energy-efficiency awareness by showing how a poor-quality supply relates to heating and stress in equipment.",
  },
  {
    icon: Users,
    title: "Accessible learning",
    text: "Makes basic power-quality learning accessible without expensive physical instruments — a browser is enough.",
  },
];

function About() {
  return (
    <div>
      <PageHeader eyebrow="Section 6" title="About the Project">
        WaveGuard is an ECE hackathon project: a browser-based simulator that demonstrates
        power-quality disturbances and explains the resulting measurements in simple language.
      </PageHeader>

      <div className="space-y-6">
        <Disclaimer />

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Project information">
            <dl className="divide-y">
              {INFO.map((item) => (
                <div key={item.term} className="grid gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <dt className="text-sm text-muted-foreground">{item.term}</dt>
                  <dd className="text-sm font-medium">{item.value}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Target users">
            <ul className="space-y-3 text-sm">
              {USERS.map((user) => (
                <li key={user} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="mt-2 size-1.5 rounded-full bg-primary" aria-hidden="true" />
                  {user}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <Panel
          title="Environmental and social impact"
          description="What the project contributes. WaveGuard is a learning tool: it does not measure or claim any energy savings or carbon reductions."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {IMPACT.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl border bg-background/50 p-4">
                <Icon className="size-5 text-success" aria-hidden="true" />
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="How the numbers are produced">
          <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li>
              <span className="font-medium text-foreground">Waveforms</span> are generated in the
              browser at 64 samples per cycle from the voltage, frequency and duration you set.
            </li>
            <li>
              <span className="font-medium text-foreground">RMS and peak</span> are computed
              directly from those samples.
            </li>
            <li>
              <span className="font-medium text-foreground">Frequency</span> is found from the
              timing of the waveform's rising zero crossings.
            </li>
            <li>
              <span className="font-medium text-foreground">THD</span> uses a discrete Fourier
              transform over whole cycles to find the fundamental and harmonics 2 to 25.
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
