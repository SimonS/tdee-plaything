import { render, screen } from "@testing-library/react";
import { activityIcon } from "./activity-icons";
import { ActivitySketch } from "./activity-sketch";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const activity = {
  title: "Lunch Weight Training",
  activityType: "WeightTraining",
  startDateLocalIso: "2024-05-05T12:00:00Z",
};
const mapSummaryPolyline = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";

const drawings = (container: HTMLElement) =>
  [...container.querySelectorAll("path")].map((path) => path.getAttribute("d"));

describe("ActivitySketch", () => {
  it("draws the route of an activity that has one, blots and all", () => {
    const { container } = render(
      <ActivitySketch
        size="large"
        activity={{ ...activity, mapSummaryPolyline }}
        routeName="Route of Lunch Run"
      />,
    );

    expect(
      screen.getByRole("img", { name: "Route of Lunch Run" }),
    ).toBeInTheDocument();
    expect(container.querySelector("circle")).not.toBeNull();
    expect(drawings(container)).not.toContain(activityIcon("WeightTraining"));
  });

  it.each([undefined, ""])(
    "draws the type's icon in two strokes, as decoration, for a route of %j",
    (route) => {
      const { container } = render(
        <ActivitySketch
          size="large"
          activity={{ ...activity, mapSummaryPolyline: route }}
          routeName="Route of Lunch Weight Training"
        />,
      );
      const barbell = activityIcon("WeightTraining");

      expect(drawings(container)).toEqual([barbell, barbell]);
      expect(container.querySelector("circle")).toBeNull();
      expect(screen.queryByRole("img")).toBeNull();
      expect(container.querySelector("svg")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(container.firstElementChild).toHaveStyle({
        backgroundColor: colours.spotActivities,
      });
    },
  );

  it("draws a compact sketch at 112px in one stroke", () => {
    const { container } = render(
      <ActivitySketch size="compact" activity={activity} />,
    );
    const block = container.firstElementChild!;

    expect(block).toHaveStyle({ width: "112px" });
    expect(
      [...block.querySelectorAll("path")].map(
        (path) => getComputedStyle(path).strokeWidth,
      ),
    ).toEqual(["0.8px", "0px"]);
  });
});
