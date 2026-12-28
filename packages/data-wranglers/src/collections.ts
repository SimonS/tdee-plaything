import type { Day, DayCount } from "@tdee/types/src/bdt";

const groupBy = <T, K extends keyof T>(arr: T[], field: K) =>
  arr.reduce<{ [key: string]: T[] }>((acc, item) => {
    const date = item[field];

    if (typeof date === "string") {
      if (acc[date] === undefined) acc[date] = [];
      acc[date].push({ ...item });
    }

    return acc;
  }, {});

const countsOf = (days: Day<unknown>[]): DayCount[] =>
  days.map(({ day, entries }) => ({ day, value: entries.length }));

const daysOf = <T, S>(
  grouped: { [day: string]: T[] },
  summarise: (item: T) => S,
): Day<S>[] =>
  Object.entries(grouped).map(([day, items]) => ({
    day,
    entries: items.map(summarise),
  }));

export { groupBy, countsOf, daysOf };
