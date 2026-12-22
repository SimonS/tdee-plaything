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
}) => (
  <Calendar
    data={aggregated}
    shades={[colours.spotFilms, colours.spotFilmsDeep]}
    responsive={responsive}
    from={aggregated[0].day}
    to={aggregated[aggregated.length - 1].day}
    onClick={(datum) => films.select(datum.day)}
  />
);

export default FilmCalendar;
