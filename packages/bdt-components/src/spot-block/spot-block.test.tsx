import { render, screen } from "@testing-library/react";
import { colours } from "../tokens/tokens";
import { SpotBlock } from "./spot-block";
import "../tokens/tokens.css";
import "../../../bdt-astro/public/style/global.scss";

describe("SpotBlock", () => {
  it("is on the spot, with its text in that spot's text colour", () => {
    render(
      <SpotBlock as="a" spot="films" className="anything" href="/films/">
        <span>Inside</span>
      </SpotBlock>,
    );

    expect(screen.getByRole("link")).toHaveStyle({
      backgroundColor: colours.spotFilms,
      color: colours.spotFilmsOn,
    });
    expect(screen.getByText("Inside")).toHaveStyle({
      color: colours.spotFilmsOn,
    });
  });

  it("shows through what it holds, so no part covers another", () => {
    render(
      <SpotBlock as="div" spot="films" className="anything">
        <span>Inside</span>
      </SpotBlock>,
    );

    expect(getComputedStyle(screen.getByText("Inside")).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)",
    );
  });

  it("is the element asked for, with that element's attributes, class and style", () => {
    render(
      <SpotBlock
        as="a"
        spot="films"
        className="anything"
        style={{ order: 3 }}
        href="/films/"
      />,
    );

    expect(screen.getByRole("link")).toHaveAttribute("href", "/films/");
    expect(screen.getByRole("link")).toHaveClass("anything");
    expect(screen.getByRole("link")).toHaveStyle({ order: "3" });
  });
});
