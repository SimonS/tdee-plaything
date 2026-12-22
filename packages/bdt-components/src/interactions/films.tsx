import type { CalendarDatum } from "@nivo/calendar";
import Calendar from "../visualisations/calendar";
import { films } from "../stores/films";
import { colours } from "../tokens/tokens";

const FilmCalendar = ({
  aggregated,
  responsive = true,
}: {
  aggregated: CalendarDatum[];
  responsive?: boolean;
}) => {
  const first = aggregated[0];
  const last = aggregated.at(-1);
  if (!first || !last) return null;

  return (
    <Calendar
      data={aggregated}
      shades={[colours.spotFilms, colours.spotFilmsDeep]}
      responsive={responsive}
      from={first.day}
      to={last.day}
      onClick={(datum) => films.select(datum.day)}
    />
  );
};

export default FilmCalendar;
