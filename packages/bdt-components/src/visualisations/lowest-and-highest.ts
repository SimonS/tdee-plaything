import type { Weighin } from "@tdee/types/src/bdt";

export const lowestAndHighest = <T extends Pick<Weighin, "weight">>(
  oldestFirst: T[],
): { lowest: T; highest: T } | undefined => {
  const weights = oldestFirst.map(({ weight }) => weight);
  const lowest = oldestFirst.findLast(
    ({ weight }) => weight === Math.min(...weights),
  );
  const highest = oldestFirst.findLast(
    ({ weight }) => weight === Math.max(...weights),
  );
  return lowest && highest && { lowest, highest };
};
