import { render, screen } from "@testing-library/react";
import { columnCount } from "../test-support/columns";
import { renderOnPhone } from "../test-support/phone";
import { activityIcon } from "./activity-icons";
import { ActivityEntry, ActivityHero } from "./activity-entry";

const day = "2024-05-05";
const activity = {
  title: "Lunch Run",
  activityType: "Run",
  startDateLocalIso: "2024-05-05T10:00:00",
};
const measured = { ...activity, distanceMeters: 5000, movingTimeSeconds: 1500 };
const mapSummaryPolyline = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";

describe.each([
  ["ActivityHero", ActivityHero],
  ["ActivityEntry", ActivityEntry],
])("%s", (_, Component) => {
  it("shows the title, and the type and date as credits", () => {
    render(<Component day={day} activity={activity} />);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Lunch Run",
    );
    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Run · Sun 5 May 2024$/,
    );
  });

  it("dates the entry by its day alone", () => {
    render(<Component day={day} activity={activity} />);

    expect(screen.getByText("Sun 5 May 2024")).toHaveAttribute(
      "datetime",
      "2024-05-05",
    );
  });

  it("links to the activity on Strava", () => {
    render(<Component day={day} activity={{ ...activity, sourceId: "123" }} />);

    expect(
      screen.getByRole("link", { name: "View on Strava" }),
    ).toHaveAttribute("href", "https://www.strava.com/activities/123");
  });

  it("has no link without a Strava ID", () => {
    render(<Component day={day} activity={activity} />);

    expect(screen.queryByRole("link")).toBeNull();
  });

  it("draws an icon beside an activity without a route, as decoration", () => {
    const { container } = render(<Component day={day} activity={activity} />);

    expect(container.querySelector("path")).toHaveAttribute(
      "d",
      activityIcon("Run"),
    );
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("writes the type as separate words", () => {
    render(
      <Component
        day={day}
        activity={{ ...activity, activityType: "WeightTraining" }}
      />,
    );

    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Weight Training · /,
    );
  });
});

describe("ActivityHero", () => {
  it("names the route after the activity", () => {
    render(
      <ActivityHero day={day} activity={{ ...activity, mapSummaryPolyline }} />,
    );

    expect(
      screen.getByRole("img", { name: "Route of Lunch Run" }),
    ).toBeInTheDocument();
  });

  it("shows the distance, time and pace under their names", () => {
    render(<ActivityHero day={day} activity={measured} />);

    const values = ["Distance", "Time", "Pace"].map(
      (name) => screen.getByText(name).nextElementSibling!.textContent,
    );
    expect(values).toEqual(["3.11 mi", "25m 0s", "8:03 /mi"]);
  });

  it("sits beside its route, or under it on a phone", () => {
    const { container } = render(
      <ActivityHero day={day} activity={measured} />,
    );
    expect(container.querySelector("article")).not.toHaveStyle({
      flexDirection: "column",
    });

    const phone = renderOnPhone(<ActivityHero day={day} activity={measured} />);
    expect(phone.getByRole("article")).toHaveStyle({
      flexDirection: "column",
    });
  });

  it("sets its figures two to a row, or all in one row on a phone", () => {
    const columns = (term: HTMLElement) => columnCount(term.closest("dl")!);

    render(<ActivityHero day={day} activity={measured} />);
    expect(columns(screen.getByText("Pace"))).toBe(2);

    const phone = renderOnPhone(<ActivityHero day={day} activity={measured} />);
    expect(columns(phone.getByText("Pace"))).toBe(3);
  });

  it("has no list of figures when there are none", () => {
    const { container } = render(
      <ActivityHero day={day} activity={activity} />,
    );

    expect(container.querySelector("dl")).toBeNull();
  });
});

describe("ActivityEntry", () => {
  it("draws the route as decoration", () => {
    const { container } = render(
      <ActivityEntry
        day={day}
        activity={{ ...activity, mapSummaryPolyline }}
      />,
    );

    expect(container.querySelector("svg path")).not.toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("sums the distance and time up in one line", () => {
    render(<ActivityEntry day={day} activity={measured} />);

    expect(screen.getByText("3.11 mi · 25m 0s")).toBeInTheDocument();
  });
});
