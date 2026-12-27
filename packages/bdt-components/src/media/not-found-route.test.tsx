import { render } from "@testing-library/react";
import { drawnBlots, drawnLine, strokeWidths } from "../test-support/ink-route";
import { phoneBody } from "../test-support/phone";
import "../tokens/tokens.css";
import { NotFoundRoute } from "./not-found-route";

const drawing = () => render(<NotFoundRoute />).container.querySelector("svg")!;

describe("NotFoundRoute", () => {
  it("is decoration, as the page's title says what's wrong", () => {
    expect(drawing()).toHaveAttribute("aria-hidden", "true");
  });

  it("is one line in ink, blotted where it starts and stops", () => {
    const svg = drawing();
    const line = drawnLine(svg);

    expect(drawnBlots(svg)).toEqual([line[0], line.at(-1)]);
    expect(svg.querySelector("path")!.closest("[filter]")).toHaveAttribute(
      "filter",
      "url(#ink)",
    );
  });

  it("fills its box without touching the edges", () => {
    const svg = drawing();
    const [, , width, height] = svg
      .getAttribute("viewBox")!
      .split(" ")
      .map(Number);
    const points = drawnLine(svg);
    const across = points.map(([x]) => x! / width!);
    const down = points.map(([, y]) => y! / height!);

    for (const positions of [across, down]) {
      expect(Math.min(...positions)).toBeGreaterThan(0);
      expect(Math.min(...positions)).toBeLessThan(0.1);
      expect(Math.max(...positions)).toBeGreaterThan(0.9);
      expect(Math.max(...positions)).toBeLessThan(1);
    }
  });

  it("draws bolder on a phone, where the whole route is smaller", () => {
    expect(strokeWidths(drawing())).toEqual(["3.4px", "1px"]);
    expect(strokeWidths(phoneBody(<NotFoundRoute />))).toEqual([
      "5.5px",
      "1.8px",
    ]);
  });
});
