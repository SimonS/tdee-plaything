import { render, screen } from "@testing-library/react";
import { RouteSketch } from "./route-sketch";
import { SKETCH_HEIGHT, SKETCH_WIDTH, sketchRoute } from "./sketch-route";
import { drawnBlots, drawnLine, strokeWidths } from "../test-support/ink-route";
import { phoneBody } from "../test-support/phone";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const route = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";

describe("RouteSketch", () => {
  it("draws two ink strokes along the route", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    const [thick, thin] = container.querySelectorAll("path");
    const { line } = sketchRoute(route);

    expect(thick!.getAttribute("d")).toMatch(/^M/);
    expect(drawnLine(container)).toEqual(
      line.map((point) => point.map((n) => Number(n.toFixed(1)))),
    );
    expect(thin!.getAttribute("d")).toBe(thick!.getAttribute("d"));
  });

  it("blots the start and the turns", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    const { blots } = sketchRoute(route);

    expect(drawnBlots(container)).toEqual(blots);
  });

  it("shows the whole of the space the route is fitted to", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );

    expect(container.querySelector("svg")).toHaveAttribute(
      "viewBox",
      `0 0 ${SKETCH_WIDTH} ${SKETCH_HEIGHT}`,
    );
  });

  it("sits on the activities spot", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );

    expect(container.firstElementChild).toHaveStyle({
      backgroundColor: colours.spotActivities,
    });
  });

  it("is an image with the name it's given", () => {
    render(
      <RouteSketch
        size="thumbnail"
        encodedPolyline={route}
        name="Route of Lunch Run"
      />,
    );

    expect(
      screen.getByRole("img", { name: "Route of Lunch Run" }),
    ).not.toHaveAttribute("aria-hidden");
  });

  it("is hidden from assistive technology without a name", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );

    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("draws a thumbnail at 168px, or 104px on a phone", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    expect(container.firstElementChild).toHaveStyle({ width: "168px" });

    const phone = phoneBody(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    expect(phone.firstElementChild).toHaveStyle({ width: "104px" });
  });

  it("leaves the thin stroke out of a thumbnail only on a phone", () => {
    const thumbnail = <RouteSketch size="thumbnail" encodedPolyline={route} />;
    const thin = (root: Element) => strokeWidths(root)[1];

    expect(thin(render(thumbnail).container)).toBe("2px");
    expect(thin(phoneBody(thumbnail))).toBe("0px");
    expect(
      thin(phoneBody(<RouteSketch size="large" encodedPolyline={route} />)),
    ).toBe("1.8px");
  });
});
