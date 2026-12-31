import type { Day, DayCount } from "@tdee/types/src/bdt";

const groupInOrder = <T, K>(
  items: T[],
  keyOf: (item: T) => K,
): { key: K; items: T[] }[] =>
  [...new Set(items.map(keyOf))].map((key) => ({
    key,
    items: items.filter((item) => keyOf(item) === key),
  }));

const countsOf = (days: Day<unknown>[]): DayCount[] =>
  days.map(({ day, entries }) => ({ day, value: entries.length }));

export { groupInOrder, countsOf };
