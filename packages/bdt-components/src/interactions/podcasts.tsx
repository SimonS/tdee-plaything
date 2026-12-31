import type { JSX } from "react";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { PodcastEntry } from "../media/podcast-entry";
import { dayFileUrl } from "../stores/day-entries";
import type { Step } from "../visualisations/heatmap-year";
import { DayBrowser, type DayBrowserData } from "./day-browser";

export const daySteps: Step[] = [
  { from: 0, desktop: 3, phone: 2 },
  { from: 1, desktop: 6, phone: 4 },
  { from: 3, desktop: 9, phone: 5 },
  { from: 6, desktop: 12, phone: 7 },
  { from: 10, desktop: 14, phone: 9 },
];

export const weekSteps: Step[] = [
  { from: 0, desktop: 3, phone: 3 },
  { from: 1, desktop: 6, phone: 7 },
  { from: 20, desktop: 9, phone: 10 },
  { from: 30, desktop: 12, phone: 14 },
  { from: 40, desktop: 14, phone: 18 },
];

const PodcastsByDay = (props: DayBrowserData<PodcastSummary>): JSX.Element => (
  <DayBrowser
    {...props}
    urlFor={(day) => dayFileUrl("podcasts", day)}
    display={{
      empty: "No listens recorded",
      failed: "Couldn't load these podcasts. Try again.",
      renderEntry: (podcast, i) => <PodcastEntry key={i} podcast={podcast} />,
    }}
    heatmap={{
      spot: "podcasts",
      noun: { one: "listen", many: "listens" },
      daySteps,
      weekSteps,
    }}
  />
);

export default PodcastsByDay;
