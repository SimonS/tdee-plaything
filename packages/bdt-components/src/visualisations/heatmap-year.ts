import type { DayCount } from "@tdee/types/src/bdt";
import type { DayRange } from "../stores/day-entries";

export type Step = { from: number; desktop: number; phone: number };

export type YearDay = DayCount & {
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
    const date = new Date(start + i * dayLength);
    const day = date.toISOString().slice(0, 10);
    return {
      day,
      value: counts.get(day) ?? 0,
      month: date.getUTCMonth() + 1,
      dayOfMonth: date.getUTCDate(),
      week: Math.floor((daysBefore + i) / 7) + 1,
      weekday: mondayFirst(date) + 1,
    };
  });
};

export const isChosen = (
  days: DayCount[],
  chosen: DayRange | undefined,
): boolean =>
  days.some(({ day }) => chosen && day >= chosen.from && day <= chosen.to);

export const totalOf = (days: DayCount[]): number =>
  days.reduce((total, { value }) => total + value, 0);

export const weeksOf = (days: YearDay[]): YearDay[][] =>
  [...new Set(days.map(({ week }) => week))].map((week) =>
    days.filter((day) => day.week === week),
  );
