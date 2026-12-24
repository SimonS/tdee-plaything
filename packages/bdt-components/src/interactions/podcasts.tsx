import type { CalendarDatum } from "@nivo/calendar";
import Calendar, { dayRange } from "../visualisations/calendar";
import { podcasts } from "../stores/podcasts";
import { colours } from "../tokens/tokens";

const PodcastCalendar = ({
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
      shades={[colours.spotPodcasts, colours.spotPodcastsDeep]}
      responsive={responsive}
      {...range}
      onClick={(datum) => podcasts.select(datum.day)}
    />
  );
};

export default PodcastCalendar;
