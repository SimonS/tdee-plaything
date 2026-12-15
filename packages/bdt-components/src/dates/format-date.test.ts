import { formatDate } from "./format-date";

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
