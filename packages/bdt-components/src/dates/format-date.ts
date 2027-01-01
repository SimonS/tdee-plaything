import type { DayRange } from "@tdee/types/src/bdt";

const enGB = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const formatDate = (date: string): string => {
  const day = date.slice(0, "yyyy-mm-dd".length);
  const parts = enGB.formatToParts(new Date(day));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    // Stryker disable next-line OptionalChaining,StringLiteral: Intl always gives every part
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month").slice(0, 3)} ${part("year")}`;
};

export const inUtc = (time: string | number): string =>
  new Date(time).toISOString().slice(0, "yyyy-mm-ddThh:mm:ss".length);

export const dayAndMonth = (date: string): string => {
  const [, day, month] = formatDate(date).split(" ");
  return `${day} ${month}`;
};

export const dayMonthAndYear = (date: string): string => {
  const [, ...rest] = formatDate(date).split(" ");
  return rest.join(" ");
};

export const monthAndYear = (date: string): string => {
  const [, , month, year] = formatDate(date).split(" ");
  return `${month} ${year}`;
};

export const formatDateRange = ({ from, to }: DayRange): string => {
  if (from === to) return formatDate(from);
  const [, firstDay, firstMonth] = formatDate(from).split(" ");
  const [, lastDay, lastMonth, year] = formatDate(to).split(" ");
  return firstMonth === lastMonth
    ? `${firstDay}–${lastDay} ${lastMonth} ${year}`
    : `${firstDay} ${firstMonth} – ${lastDay} ${lastMonth} ${year}`;
};
