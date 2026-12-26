import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { grid } from "./media-entry.module.css";
import { MissingPicture } from "./missing-picture";
import { renderOnPhone } from "../test-support/phone";
import { onSpotColour, spotColour } from "../tokens/tokens";

const strokes = (picture: HTMLElement) => {
  const style = picture.ownerDocument.defaultView!.getComputedStyle(picture);
  return ["--thick", "--thin"].map((name) => style.getPropertyValue(name));
};

const inGrid = (picture: ReactElement) => <div className={grid}>{picture}</div>;

describe("MissingPicture", () => {
  it.each([
    ["films", "2 / 3"],
    ["podcasts", "1"],
  ] as const)(
    "draws its icon in ink on the %s spot, in the shape of the picture it stands in for",
    (spot, aspectRatio) => {
      render(<MissingPicture spot={spot} name="No picture" />);
      const picture = screen.getByRole("img", { name: "No picture" });

      expect(picture).toHaveAttribute("viewBox", "0 -20 300 300");
      expect(picture).toHaveStyle({ width: "112px", aspectRatio });
      expect(picture.style.backgroundColor).toBe(spotColour(spot));
      expect(picture.style.getPropertyValue("--ink-colour")).toBe(
        onSpotColour(spot),
      );
    },
  );

  it("draws the icon through the ink filter", () => {
    render(<MissingPicture spot="films" name="No picture" />);

    expect(screen.getByRole("img").firstElementChild).toHaveAttribute(
      "filter",
      "url(#ink)",
    );
  });

  it("is drawn finer, with a second stroke, only in a grid wider than a phone", () => {
    const picture = <MissingPicture spot="films" name="No picture" />;

    const { unmount } = render(inGrid(picture));
    expect(strokes(screen.getByRole("img"))).toEqual(["7px", "2.2px"]);
    unmount();

    render(picture);
    expect(strokes(screen.getByRole("img"))).toEqual(["12px", "0px"]);

    const phone = renderOnPhone(inGrid(picture));
    expect(strokes(phone.getByRole("img"))).toEqual(["12px", "0px"]);
  });
});
