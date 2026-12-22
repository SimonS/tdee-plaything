import type { CalendarDatum } from "@nivo/calendar";
import Calendar from "../visualisations/calendar";
import { podcasts } from "../stores/podcasts";
import { colours } from "../tokens/tokens";

const PodcastCalendar = ({
  aggregated,
  responsive = true,
}: {
  aggregated: CalendarDatum[];
  responsive?: boolean;
}) => (
  <Calendar
    data={aggregated}
    shades={[colours.spotPodcasts, colours.spotPodcastsDeep]}
    responsive={responsive}
    from={aggregated[0].day}
    to={aggregated[aggregated.length - 1].day}
    onClick={(datum) => podcasts.select(datum.day)}
  />
);

export default PodcastCalendar;
