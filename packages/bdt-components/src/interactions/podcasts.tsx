import type { DayCount } from "@tdee/types/src/bdt";
import type { Step } from "../visualisations/heatmap-year";
import Heatmap from "../visualisations/heatmap";
import { podcasts } from "../stores/podcasts";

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

const PodcastCalendar = ({
  aggregated,
  currentYear,
}: {
  aggregated: DayCount[];
  currentYear: number;
}) => (
  <Heatmap
    data={aggregated}
    currentYear={currentYear}
    spot="podcasts"
    noun={{ one: "listen", many: "listens" }}
    daySteps={daySteps}
    weekSteps={weekSteps}
    onSelect={podcasts.select}
    onSelectWeek={podcasts.selectWeek}
  />
);

export default PodcastCalendar;
