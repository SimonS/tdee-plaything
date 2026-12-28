import type { Weighin } from "@tdee/types/src/bdt";

export const lowestAndHighest = <T extends Pick<Weighin, "weight">>(
  oldestFirst: T[],
): { lowest: T; highest: T } | undefined => {
  if (oldestFirst.length === 0) return undefined;

  const newestFirst = [...oldestFirst].reverse();
  const weights = newestFirst.map(({ weight }) => weight);
  const latestAt = (target: number) =>
    newestFirst.find(({ weight }) => weight === target)!;
  return {
    lowest: latestAt(Math.min(...weights)),
    highest: latestAt(Math.max(...weights)),
  };
};
