import type {
  Activity,
  Day,
  Film,
  IsoDate,
  LifelogItem,
  LifelogItemOf,
  Podcast,
  Weighin,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import { groupInOrder } from "./collections";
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

type Kind = LifelogItem["kind"];

type EntryOf<K extends Kind> = LifelogItemOf<K>["entry"];

const logged =
  <K extends Kind>(
    kind: K,
    clockTimeOf: (entry: WithPostOrder<EntryOf<K>>) => string,
  ) =>
  (entry: WithPostOrder<EntryOf<K>>) => {
    const clockTime = clockTimeOf(entry);
    return {
      clockTime,
      posted: entry,
      item: {
        day: clockTime.slice(0, "yyyy-mm-dd".length),
        kind,
        entry: withoutPostOrder<EntryOf<K>>(entry),
      },
    };
  };

const lifelogOf = (
  weighins: WithPostOrder<Weighin>[],
  films: WithPostOrder<Film>[],
  podcasts: WithPostOrder<Podcast>[],
  activities: WithPostOrder<Activity>[],
): LifelogItem[] =>
  [
    ...weighins.map(
      logged("weighin", ({ weighinTime, date }) => weighinTime || date),
    ),
    ...films.map(logged("film", ({ watchedDate }) => endOf(watchedDate))),
    ...podcasts.map(
      logged("podcast", ({ listenDate }) => inLondon(listenDate)),
    ),
    ...activities.map(
      logged("activity", ({ startDateLocalIso }) =>
        withoutZone(startDateLocalIso),
      ),
    ),
  ]
    .sort(
      (a, b) =>
        b.clockTime.localeCompare(a.clockTime) ||
        newestPostFirst(a.posted, b.posted),
    )
    .map(({ item }) => item);

export const ofKind = <K extends Kind>(
  lifelog: LifelogItem[],
  kind: K,
): LifelogItemOf<K>[] =>
  lifelog.filter((item): item is LifelogItemOf<K> => item.kind === kind);

export const byDay = <T extends { day: IsoDate }>(items: T[]): Day<T>[] =>
  groupInOrder(items, ({ day }) => day).map(({ key, items: entries }) => ({
    day: key,
    entries,
  }));

export default lifelogOf;
