import { render } from "@testing-library/react";
import { TintFilters, tint } from "./tint-filters";

const filterFor = (container: HTMLElement, id: string) =>
  container.querySelector(`filter#${id}`);

const tableValues = (filter: Element) =>
  ["R", "G", "B"].map((channel) =>
    filter
      .querySelector(`feComponentTransfer:last-of-type feFunc${channel}`)
      ?.getAttribute("tableValues"),
  );

describe("TintFilters", () => {
  it("maps shadows to ink, mid-tones to the films spot and highlights to the ground", () => {
    const { container } = render(<TintFilters spots={["films"]} />);
    const filter = filterFor(container, "tint-films")!;

    expect(tableValues(filter)).toEqual([
      "0.043 1 1",
      "0.043 0.8 1",
      "0.043 0 1",
    ]);
  });

  it("maps mid-tones to the podcasts spot", () => {
    const { container } = render(<TintFilters spots={["podcasts"]} />);
    const filter = filterFor(container, "tint-podcasts")!;

    expect(tableValues(filter)).toEqual([
      "0.043 0 1",
      "0.043 0.639 1",
      "0.043 0.878 1",
    ]);
  });

  it("converts to luminance, then lifts the contrast, before the gradient map", () => {
    const { container } = render(<TintFilters spots={["films"]} />);
    const filter = filterFor(container, "tint-films")!;
    const steps = [...filter.children];

    expect(steps.map((step) => step.tagName)).toEqual([
      "feColorMatrix",
      "feComponentTransfer",
      "feComponentTransfer",
    ]);
    expect(steps[0]?.getAttribute("values")).toBe(
      "0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0",
    );
    for (const channel of steps[1]!.children) {
      expect(channel.getAttribute("type")).toBe("linear");
      expect(channel.getAttribute("slope")).toBe("1.2");
      expect(channel.getAttribute("intercept")).toBe("-0.08");
    }
    expect(steps[1]?.children).toHaveLength(3);
  });

  it("works in sRGB, so the map lands on the tokens' colours", () => {
    const { container } = render(<TintFilters spots={["films"]} />);

    expect(
      filterFor(container, "tint-films")!.getAttribute(
        "color-interpolation-filters",
      ),
    ).toBe("sRGB");
  });

  it("renders one filter per spot, out of the page's layout and accessibility tree", () => {
    const { container } = render(<TintFilters spots={["films", "podcasts"]} />);
    const svg = container.querySelector("svg")!;

    expect(svg.querySelectorAll("filter")).toHaveLength(2);
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("width", "0");
    expect(svg).toHaveAttribute("height", "0");
  });

  it("refers to a spot's filter by the id it renders", () => {
    expect(tint("films")).toBe("url(#tint-films)");
  });
});
