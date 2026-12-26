import type {
  Activity,
  Day,
  Film,
  LifelogEntry,
  LifelogItem,
  Podcast,
  Weighin,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import { daysOf, groupBy } from "./collections";
import { newestPostFirst, withoutPostOrder } from "./postOrder";

const londonClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/London",
  dateStyle: "short",
  timeStyle: "medium",
});

const inLondon = (instant: string): string =>
  londonClock.format(new Date(instant)).replace(" ", "T");

const withoutZone = (time: string): string =>
  time.slice(0, "yyyy-mm-ddThh:mm:ss".length);

const endOf = (day: string): string => `${day}T24:00:00`;

const withClockTime =
  <T extends LifelogEntry>(clockTimeOf: (entry: WithPostOrder<T>) => string) =>
  (entry: WithPostOrder<T>) => ({ entry, clockTime: clockTimeOf(entry) });

const lifelogOf = (
  weighins: WithPostOrder<Weighin>[],
  films: WithPostOrder<Film>[],
  podcasts: WithPostOrder<Podcast>[],
  activities: WithPostOrder<Activity>[],
): LifelogItem[] =>
  [
    ...weighins.map(
      withClockTime<Weighin>((entry) => entry.weighinTime || entry.date),
    ),
    ...films.map(withClockTime<Film>((entry) => endOf(entry.watchedDate))),
    ...podcasts.map(
      withClockTime<Podcast>((entry) => inLondon(entry.listenDate)),
    ),
    ...activities.map(
      withClockTime<Activity>((entry) => withoutZone(entry.startDateLocalIso)),
    ),
  ]
    .sort(
      (a, b) =>
        b.clockTime.localeCompare(a.clockTime) ||
        newestPostFirst(a.entry, b.entry),
    )
    .map(({ entry, clockTime }) => ({
      day: clockTime.slice(0, 10),
      entry: withoutPostOrder<LifelogEntry>(entry),
    }));

export const byDay = (items: LifelogItem[]): Day<LifelogEntry>[] =>
  daysOf(groupBy(items, "day"), ({ entry }) => entry);

export default lifelogOf;
