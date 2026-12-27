import { render } from "@testing-library/react";
import { NotFoundRoute } from "./not-found-route";

const drawing = () => render(<NotFoundRoute />).container.querySelector("svg")!;

const pointsOf = (svg: SVGSVGElement) =>
  [
    ...svg
      .querySelector("path")!
      .getAttribute("d")!
      .matchAll(/[\d.-]+ [\d.-]+/g),
  ].map(([point]) => point.split(" ").map(Number) as [number, number]);

describe("NotFoundRoute", () => {
  it("is decoration, as the page's title says what's wrong", () => {
    expect(drawing()).toHaveAttribute("aria-hidden", "true");
  });

  it("is one line in ink, blotted where it starts and stops", () => {
    const svg = drawing();
    const points = pointsOf(svg);
    const blots = [...svg.querySelectorAll("circle")].map((blot) => [
      Number(blot.getAttribute("cx")),
      Number(blot.getAttribute("cy")),
    ]);

    expect(blots).toEqual([points[0], points.at(-1)]);
    expect(svg.firstElementChild).toHaveAttribute("filter", "url(#ink)");
  });

  it("fits its box", () => {
    const svg = drawing();
    const [, , width, height] = svg
      .getAttribute("viewBox")!
      .split(" ")
      .map(Number);

    for (const [x, y] of pointsOf(svg)) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(width!);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(height!);
    }
  });
});
