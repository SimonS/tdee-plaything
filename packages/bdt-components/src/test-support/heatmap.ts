import type { CalendarDatum } from "@nivo/calendar";
import { colours } from "../tokens/tokens";
import { heatSteps } from "../visualisations/calendar";
import { asDomColour } from "./as-dom-colour";

export const dayFills = (container: HTMLElement): Set<string> =>
  new Set(
    Array.from(container.querySelectorAll("rect"))
      .map((day) => day.style.fill)
      .filter((fill) => fill !== ""),
  );

export const risingCounts = (year: number): CalendarDatum[] =>
  [1, 3, 5, 7, 9].map((value) => ({ day: `${year}-01-0${value}`, value }));

export const heatmapFills = (spot: string, deep: string): Set<string> =>
  new Set([colours.wash, ...heatSteps(spot, deep)].map(asDomColour));
