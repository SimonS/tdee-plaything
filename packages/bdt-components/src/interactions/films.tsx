import type { CalendarDatum } from "@nivo/calendar";
import Calendar, { dayRange } from "../visualisations/calendar";
import { films } from "../stores/films";
import { colours } from "../tokens/tokens";

const FilmCalendar = ({
  aggregated,
  // Stryker disable next-line BooleanLiteral: visual only (responsive sizing and animation)
  responsive = true,
}: {
  aggregated: CalendarDatum[];
  responsive?: boolean;
}) => {
  const range = dayRange(aggregated);
  if (!range) return null;

  return (
    <Calendar
      data={aggregated}
      shades={[colours.spotFilms, colours.spotFilmsDeep]}
      responsive={responsive}
      {...range}
      onClick={(datum) => films.select(datum.day)}
    />
  );
};

export default FilmCalendar;
