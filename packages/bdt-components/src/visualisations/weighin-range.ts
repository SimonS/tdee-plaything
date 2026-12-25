import type { Weighin } from "@tdee/types/src/bdt";

type Period = { from: Date; before?: Date };

const daysBack = (latest: Date, days: number): Period => ({
  from: new Date(
    latest.getFullYear(),
    latest.getMonth(),
    latest.getDate() - days,
  ),
});

const monthsBack = (latest: Date, months: number): Period => {
  const year = latest.getFullYear();
  const month = latest.getMonth() - months;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return { from: new Date(year, month, Math.min(latest.getDate(), lastDay)) };
};

const startOfYear = (latest: Date, yearsBack: number): Date =>
  new Date(latest.getFullYear() - yearsBack, 0);

const periods = {
  "1 week": (latest: Date): Period => daysBack(latest, 7),
  "1 month": (latest: Date): Period => monthsBack(latest, 1),
  "3 months": (latest: Date): Period => monthsBack(latest, 3),
  "6 months": (latest: Date): Period => monthsBack(latest, 6),
  "This year": (latest: Date): Period => ({ from: startOfYear(latest, 0) }),
  "Last year": (latest: Date): Period => ({
    from: startOfYear(latest, 1),
    before: startOfYear(latest, 0),
  }),
  Max: (): Period => ({ from: new Date(0) }),
};

export type WeighinRange = keyof typeof periods;

export const ranges = Object.keys(periods) as WeighinRange[];

export const weighinsInRange = <T extends Pick<Weighin, "weighinTime">>(
  range: WeighinRange,
  oldestFirst: T[],
): T[] => {
  const latest = oldestFirst.at(-1);
  if (!latest) return [];

  const { from, before } = periods[range](new Date(latest.weighinTime));
  return oldestFirst.filter(({ weighinTime }) => {
    const time = new Date(weighinTime);
    return time >= from && (!before || time < before);
  });
};
