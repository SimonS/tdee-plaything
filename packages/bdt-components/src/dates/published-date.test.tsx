import { render, screen } from "@testing-library/react";
import { PublishedDate, dateCredit } from "./published-date";

describe("PublishedDate", () => {
  it("shows the formatted date, keeping the original as its machine-readable value", () => {
    render(<PublishedDate date="2024-05-05T10:00:00" />);
    const time = screen.getByText("Sun 5 May 2024");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2024-05-05T10:00:00");
  });

  it("marks the date as the entry's published date", () => {
    render(<PublishedDate date="2024-05-05T10:00:00" />);
    expect(screen.getByText("Sun 5 May 2024")).toHaveClass("dt-published");
  });
});

describe("dateCredit", () => {
  it("gives the published date for a date that parses", () => {
    render(<p>{dateCredit("2024-05-05T10:00:00")}</p>);
    expect(screen.getByText("Sun 5 May 2024")).toHaveClass("dt-published");
  });

  it.each(["", "not a date"])("gives nothing for %j", (date) => {
    expect(dateCredit(date)).toBeUndefined();
  });
});
