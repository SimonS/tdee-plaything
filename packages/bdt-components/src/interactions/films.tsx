import type { JSX } from "react";
import type { FilmSummary, IsoDate } from "@tdee/types/src/bdt";
import { FilmEntry } from "../media/film-entry";
import type { Step } from "../visualisations/heatmap-year";
import { DayBrowser, type DayBrowserData } from "./day-browser";

export const urlFor = (day: IsoDate): string => `/films/day/${day}.json`;

export const daySteps: Step[] = [
  { from: 0, desktop: 3, phone: 2 },
  { from: 1, desktop: 7, phone: 4 },
  { from: 2, desktop: 10, phone: 6 },
  { from: 3, desktop: 14, phone: 9 },
];

export const weekSteps: Step[] = [
  { from: 0, desktop: 3, phone: 3 },
  { from: 1, desktop: 6, phone: 7 },
  { from: 2, desktop: 9, phone: 10 },
  { from: 4, desktop: 12, phone: 14 },
  { from: 6, desktop: 14, phone: 18 },
];

const FilmsByDay = (props: DayBrowserData<FilmSummary>): JSX.Element => (
  <DayBrowser
    {...props}
    urlFor={urlFor}
    display={{
      empty: "No films watched",
      failed: "Couldn't load these films. Try again.",
      renderEntry: (film, i) => <FilmEntry key={i} film={film} />,
    }}
    heatmap={{
      spot: "films",
      noun: { one: "film", many: "films" },
      daySteps,
      weekSteps,
    }}
  />
);

export default FilmsByDay;
