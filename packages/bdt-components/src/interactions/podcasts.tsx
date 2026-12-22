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
}) => {
  const first = aggregated[0];
  const last = aggregated.at(-1);
  if (!first || !last) return null;

  return (
    <Calendar
      data={aggregated}
      shades={[colours.spotPodcasts, colours.spotPodcastsDeep]}
      responsive={responsive}
      from={first.day}
      to={last.day}
      onClick={(datum) => podcasts.select(datum.day)}
    />
  );
};

export default PodcastCalendar;
