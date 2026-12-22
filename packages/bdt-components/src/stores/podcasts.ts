import type { PodcastSummary } from "@tdee/types/src/bdt";
import { createDayStore } from "./day-entries";

export const podcasts = createDayStore<PodcastSummary>(
  (day) => `/podcasts/day/${day}.json`,
);
