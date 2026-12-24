import type { DayCount, Step } from "../visualisations/heatmap-year";
import Heatmap from "../visualisations/heatmap";
import { films } from "../stores/films";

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

const FilmCalendar = ({
  aggregated,
  currentYear,
}: {
  aggregated: DayCount[];
  currentYear: number;
}) => {
  const first = aggregated[0];
  if (!first) return null;

  return (
    <Heatmap
      data={aggregated}
      firstYear={Number(first.day.slice(0, 4))}
      currentYear={currentYear}
      colour="var(--spot-films-deep)"
      noun={{ one: "film", many: "films" }}
      daySteps={daySteps}
      weekSteps={weekSteps}
      onSelect={films.select}
    />
  );
};

export default FilmCalendar;
