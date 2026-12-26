import { render, screen } from "@testing-library/react";
import { Activities } from "./activities";

const activities = ["Third", "Second", "First"].map((title, i) => ({
  title,
  activityType: "Run",
  startDateLocalIso: `2024-05-0${3 - i}T10:00:00`,
  mapSummaryPolyline: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
}));

const titles = () =>
  screen.getAllByRole("heading").map((heading) => heading.textContent);

describe("Activities", () => {
  it("makes the first activity the hero and lists the rest", () => {
    render(<Activities activities={activities} withHero />);

    expect(titles()).toEqual(["Third", "Second", "First"]);
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(
      screen.getByRole("img", { name: "Route of Third" }),
    ).toBeInTheDocument();
  });

  it("lists every activity without a hero", () => {
    render(<Activities activities={activities} />);

    expect(titles()).toEqual(["Third", "Second", "First"]);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows nothing when there are no activities", () => {
    render(<Activities activities={[]} withHero />);

    expect(screen.queryByRole("article")).toBeNull();
  });

  it("carries the one filter its sketches share", () => {
    const { container } = render(<Activities activities={activities} />);

    expect(container.querySelectorAll("filter")).toHaveLength(1);
  });
});
