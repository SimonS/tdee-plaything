import type { FilmSummary } from "@tdee/types/src/bdt";
import { createDayStore } from "./day-entries";

export const films = createDayStore<FilmSummary>(
  (day) => `/films/day/${day}.json`,
);
