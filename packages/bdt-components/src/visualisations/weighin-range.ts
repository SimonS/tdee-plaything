import type { Weighin } from "@tdee/types/src/bdt";

const weeksIn = {
  "2 weeks": 2,
  "6 weeks": 6,
  "3 months": 13,
  "Since 2019": Infinity,
};

export type WeighinRange = keyof typeof weeksIn;

export const ranges = Object.keys(weeksIn) as WeighinRange[];

export const weighinsInRange = <T extends Pick<Weighin, "weighinTime">>(
  range: WeighinRange,
  oldestFirst: T[],
): T[] => {
  const latest = oldestFirst.at(-1);
  const weeks = weeksIn[range];
  if (!latest || weeks === Infinity) return oldestFirst;

  const start = new Date(latest.weighinTime);
  start.setDate(start.getDate() - weeks * 7);
  start.setHours(0, 0, 0, 0);
  return oldestFirst.filter(
    ({ weighinTime }) => new Date(weighinTime) >= start,
  );
};
