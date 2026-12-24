import type { DayCount, IsoDate } from "@tdee/types/src/bdt";

export type Step = { from: number; desktop: number; phone: number };

export type YearDay = {
  date: IsoDate;
  count: number;
  month: number;
  dayOfMonth: number;
  week: number;
  weekday: number;
};

const dayLength = 24 * 60 * 60 * 1000;

const mondayFirst = (date: Date): number => (date.getUTCDay() + 6) % 7;

export const stepFor = (steps: Step[], count: number): Step =>
  steps.reduce((reached, step) => (count >= step.from ? step : reached));

export const daysOfYear = (year: number, data: DayCount[]): YearDay[] => {
  const counts = new Map(data.map(({ day, value }) => [day, value]));
  const start = Date.UTC(year, 0);
  const length = (Date.UTC(year + 1, 0) - start) / dayLength;
  const daysBefore = mondayFirst(new Date(start));

  return Array.from({ length }, (_, i) => {
    const day = new Date(start + i * dayLength);
    const date = day.toISOString().slice(0, 10);
    return {
      date,
      count: counts.get(date) ?? 0,
      month: day.getUTCMonth() + 1,
      dayOfMonth: day.getUTCDate(),
      week: Math.floor((daysBefore + i) / 7) + 1,
      weekday: mondayFirst(day) + 1,
    };
  });
};

export const totalOf = (counts: { count: number }[]): number =>
  counts.reduce((total, { count }) => total + count, 0);

export const weeksOf = (days: YearDay[]): YearDay[][] =>
  [...new Set(days.map(({ week }) => week))].map((week) =>
    days.filter((day) => day.week === week),
  );
