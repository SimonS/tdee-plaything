import {
  dayAndMonth,
  dayMonthAndYear,
  formatDate,
  formatDateRange,
  inUtc,
  monthAndYear,
} from "./format-date";

describe("formatDate", () => {
  it.each([
    [0, "Tue 13 Jan 2026"],
    [1, "Fri 13 Feb 2026"],
    [2, "Fri 13 Mar 2026"],
    [3, "Mon 13 Apr 2026"],
    [4, "Wed 13 May 2026"],
    [5, "Sat 13 Jun 2026"],
    [6, "Mon 13 Jul 2026"],
    [7, "Thu 13 Aug 2026"],
    [8, "Sun 13 Sep 2026"],
    [9, "Tue 13 Oct 2026"],
    [10, "Fri 13 Nov 2026"],
    [11, "Sun 13 Dec 2026"],
  ])("formats the 13th of month %i as %s", (month, expected) => {
    expect(formatDate(new Date(2026, month, 13))).toBe(expected);
  });

  it("writes single-digit days without a leading zero", () => {
    expect(formatDate(new Date(2026, 11, 1))).toBe("Tue 1 Dec 2026");
  });

  it("reads an ISO date string", () => {
    expect(formatDate("2024-05-05T10:00:00")).toBe("Sun 5 May 2024");
  });
});

describe("inUtc", () => {
  it.each([
    ["2026-07-21T23:30:00+0000", "2026-07-21T23:30:00"],
    [Date.UTC(2026, 6, 21, 23, 30), "2026-07-21T23:30:00"],
  ])(
    "gives %s without a zone, so it reads the same everywhere",
    (time, written) => {
      expect(inUtc(time)).toBe(written);
    },
  );
});

describe("formatDateRange", () => {
  it.each([
    ["2025-03-10", "2025-03-16", "10–16 Mar 2025"],
    ["2025-04-28", "2025-05-04", "28 Apr – 4 May 2025"],
    ["2023-01-01", "2023-01-01", "Sun 1 Jan 2023"],
  ])("formats %s to %s as %s", (from, to, expected) => {
    expect(formatDateRange({ from, to })).toBe(expected);
  });
});

describe("parts of a date", () => {
  const date = new Date(2026, 8, 5);

  it("dayAndMonth leaves out the weekday and year", () => {
    expect(dayAndMonth(date)).toBe("5 Sep");
  });

  it("dayMonthAndYear leaves out the weekday", () => {
    expect(dayMonthAndYear(date)).toBe("5 Sep 2026");
  });

  it("monthAndYear leaves out the weekday and day", () => {
    expect(monthAndYear(date)).toBe("Sep 2026");
  });
});
