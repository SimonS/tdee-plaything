import type { Weighin } from "@tdee/types/src/bdt";

const daysBefore = (latest: Date, days: number): number =>
  Date.UTC(
    latest.getUTCFullYear(),
    latest.getUTCMonth(),
    latest.getUTCDate() - days,
  );

const monthsBefore = (latest: Date, months: number): number => {
  const year = latest.getUTCFullYear();
  const month = latest.getUTCMonth() - months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(latest.getUTCDate(), lastDay));
};

const starts = {
  "1 week": (latest: Date): number => daysBefore(latest, 7),
  "1 month": (latest: Date): number => monthsBefore(latest, 1),
  "3 months": (latest: Date): number => monthsBefore(latest, 3),
  "6 months": (latest: Date): number => monthsBefore(latest, 6),
  "1 year": (latest: Date): number => monthsBefore(latest, 12),
  YTD: (latest: Date): number => Date.UTC(latest.getUTCFullYear(), 0),
  Max: (): number => 0,
};

export type WeighinRange = keyof typeof starts;

export const ranges = Object.keys(starts) as WeighinRange[];

export const weighinsInRange = <T extends Pick<Weighin, "weighinTime">>(
  range: WeighinRange,
  oldestFirst: T[],
): T[] => {
  const latest = oldestFirst.at(-1);
  if (!latest) return [];

  const start = starts[range](new Date(latest.weighinTime));
  return oldestFirst.filter(
    ({ weighinTime }) => new Date(weighinTime).getTime() >= start,
  );
};
