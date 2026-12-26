import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { InkFilter, RouteSketch } from "./route-sketch";
import { SKETCH_HEIGHT, SKETCH_WIDTH, sketchRoute } from "./sketch-route";
import { renderOnPhone } from "../test-support/phone";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const route = "_p~iF~ps|U_ulLnnqC_mqNvxq`@";

const phoneFrame = (ui: ReactElement): HTMLElement => {
  renderOnPhone(ui);
  return [...document.querySelectorAll("iframe")].at(-1)!.contentDocument!.body;
};

describe("RouteSketch", () => {
  it("draws two ink strokes along the route", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    const [thick, thin] = container.querySelectorAll("path");
    const { line } = sketchRoute(route);
    const drawn = thick!
      .getAttribute("d")!
      .slice(1)
      .split("L")
      .map((point) => point.split(" ").map(Number));

    expect(thick!.getAttribute("d")).toMatch(/^M/);
    expect(drawn).toEqual(
      line.map((point) => point.map((n) => Number(n.toFixed(1)))),
    );
    expect(thin!.getAttribute("d")).toBe(thick!.getAttribute("d"));
  });

  it("blots the start and the turns", () => {
    const { container } = render(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    const { blots } = sketchRoute(route);

    expect(
      [...container.querySelectorAll("circle")].map((blot) => [
        Number(blot.getAttribute("cx")),
        Number(blot.getAttribute("cy")),
      ]),
    ).toEqual(blots);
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

    const phone = phoneFrame(
      <RouteSketch size="thumbnail" encodedPolyline={route} />,
    );
    expect(phone.firstElementChild).toHaveStyle({ width: "104px" });
  });

  it("leaves the thin stroke out of a thumbnail only on a phone", () => {
    const thumbnail = <RouteSketch size="thumbnail" encodedPolyline={route} />;
    const thin = (root: HTMLElement) => root.querySelectorAll("path")[1];

    expect(thin(render(thumbnail).container)).toBeVisible();
    expect(thin(phoneFrame(thumbnail))).toHaveStyle({ display: "none" });
    expect(
      thin(phoneFrame(<RouteSketch size="large" encodedPolyline={route} />)),
    ).not.toHaveStyle({ display: "none" });
  });
});

describe("InkFilter", () => {
  it("is the filter the sketch goes through", () => {
    const { container } = render(
      <>
        <InkFilter />
        <RouteSketch size="thumbnail" encodedPolyline={route} />
      </>,
    );

    expect(container.querySelector("g")).toHaveAttribute(
      "filter",
      `url(#${container.querySelector("filter")!.id})`,
    );
    expect(container.querySelector("filter")!.id).not.toBe("");
  });

  it("wobbles the ink with the same noise on every load", () => {
    const { container } = render(<InkFilter />);
    const noise = container.querySelector("feTurbulence")!;
    const wobble = container.querySelector("feDisplacementMap")!;

    expect(noise).toHaveAttribute("seed", "11");
    expect(wobble).toHaveAttribute("scale", "9");
    expect(wobble).toHaveAttribute("in2", noise.getAttribute("result"));
  });

  it("leaves room around the sketch for the wobble, whatever the route's shape", () => {
    const { container } = render(<InkFilter />);
    const filter = container.querySelector("filter")!;
    const region = ["filterUnits", "x", "y", "width", "height"].map((name) =>
      filter.getAttribute(name),
    );

    expect(region).toEqual(["userSpaceOnUse", "-20", "-20", "340", "300"]);
  });
});
