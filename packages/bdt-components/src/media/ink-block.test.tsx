import { render } from "@testing-library/react";
import { InkBlock, InkFilter } from "./ink-block";

describe("InkFilter", () => {
  it("is the filter a block's ink goes through", () => {
    const { container } = render(
      <>
        <InkFilter />
        <InkBlock size="thumbnail">ink</InkBlock>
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
