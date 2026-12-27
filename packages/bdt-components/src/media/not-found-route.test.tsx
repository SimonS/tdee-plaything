import { render } from "@testing-library/react";
import { NotFoundRoute } from "./not-found-route";

const drawing = () => render(<NotFoundRoute />).container.querySelector("svg")!;

const pointsOf = (svg: SVGSVGElement) =>
  svg
    .querySelector("path")!
    .getAttribute("d")!
    .slice(1)
    .split("L")
    .map((point) => point.split(" ").map(Number));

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

  it("fills its box without touching the edges", () => {
    const svg = drawing();
    const [, , width, height] = svg
      .getAttribute("viewBox")!
      .split(" ")
      .map(Number);
    const points = pointsOf(svg);
    const across = points.map(([x]) => x! / width!);
    const down = points.map(([, y]) => y! / height!);

    for (const positions of [across, down]) {
      expect(Math.min(...positions)).toBeGreaterThan(0);
      expect(Math.min(...positions)).toBeLessThan(0.1);
      expect(Math.max(...positions)).toBeGreaterThan(0.9);
      expect(Math.max(...positions)).toBeLessThan(1);
    }
  });
});
