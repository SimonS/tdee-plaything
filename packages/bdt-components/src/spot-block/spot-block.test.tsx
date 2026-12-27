import { render, screen } from "@testing-library/react";
import { colours } from "../tokens/tokens";
import { SpotBlock } from "./spot-block";
import "../tokens/tokens.css";

describe("SpotBlock", () => {
  it("sets itself and all it holds on the spot, in that spot's text colour", () => {
    render(
      <SpotBlock as="a" spot="films" className="anything" href="/films/">
        <span>Inside</span>
      </SpotBlock>,
    );
    const onTheSpot = {
      backgroundColor: colours.spotFilms,
      color: colours.spotFilmsOn,
    };

    expect(screen.getByRole("link")).toHaveStyle(onTheSpot);
    expect(screen.getByText("Inside")).toHaveStyle(onTheSpot);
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
