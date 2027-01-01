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
    ["2026-01-13", "Tue 13 Jan 2026"],
    ["2026-02-13", "Fri 13 Feb 2026"],
    ["2026-03-13", "Fri 13 Mar 2026"],
    ["2026-04-13", "Mon 13 Apr 2026"],
    ["2026-05-13", "Wed 13 May 2026"],
    ["2026-06-13", "Sat 13 Jun 2026"],
    ["2026-07-13", "Mon 13 Jul 2026"],
    ["2026-08-13", "Thu 13 Aug 2026"],
    ["2026-09-13", "Sun 13 Sep 2026"],
    ["2026-10-13", "Tue 13 Oct 2026"],
    ["2026-11-13", "Fri 13 Nov 2026"],
    ["2026-12-13", "Sun 13 Dec 2026"],
  ])("formats %s as %s", (date, expected) => {
    expect(formatDate(date)).toBe(expected);
  });

  it("writes single-digit days without a leading zero", () => {
    expect(formatDate("2026-12-01")).toBe("Tue 1 Dec 2026");
  });

  describe.each(["UTC", "America/New_York", "Pacific/Auckland"])(
    "in %s",
    (zone) => {
      beforeEach(() => {
        vi.stubEnv("TZ", zone);
        vi.resetModules();
      });
      afterEach(() => vi.unstubAllEnvs());

      it.each(["2024-05-05", "2024-05-05T00:00:00", "2024-05-05T23:59:59"])(
        "gives %s the date it's written with",
        async (date) => {
          const { formatDate } = await import("./format-date");

          expect(formatDate(date)).toBe("Sun 5 May 2024");
        },
      );
    },
  );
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
  const date = "2026-09-05";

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
