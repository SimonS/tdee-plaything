import { render, screen } from "@testing-library/react";
import { FilmRatingSquares } from "./film-rating-squares";

const fills = (container: HTMLElement) =>
  [...container.querySelectorAll("[data-fill]")].map((square) =>
    square.getAttribute("data-fill"),
  );

describe("FilmRatingSquares", () => {
  it("fills one square per star, out of five", () => {
    const { container } = render(<FilmRatingSquares rating={4} />);

    expect(fills(container)).toEqual([
      "filled",
      "filled",
      "filled",
      "filled",
      "empty",
    ]);
  });

  it("half fills the square for a half star", () => {
    const { container } = render(<FilmRatingSquares rating={3.5} />);

    expect(fills(container)).toEqual([
      "filled",
      "filled",
      "filled",
      "half",
      "empty",
    ]);
  });

  it("fills every square for five stars", () => {
    const { container } = render(<FilmRatingSquares rating={5} />);

    expect(fills(container)).toEqual([
      "filled",
      "filled",
      "filled",
      "filled",
      "filled",
    ]);
  });

  it("names the rating for assistive technology", () => {
    render(<FilmRatingSquares rating={4} />);

    expect(
      screen.getByRole("img", { name: "Rated 4 out of 5" }),
    ).toBeInTheDocument();
  });

  it("names a half-star rating", () => {
    render(<FilmRatingSquares rating={3.5} />);

    expect(
      screen.getByRole("img", { name: "Rated 3.5 out of 5" }),
    ).toBeInTheDocument();
  });

  it("shows nothing for an unrated film", () => {
    const { container } = render(<FilmRatingSquares rating={0} />);

    expect(container).toBeEmptyDOMElement();
  });
});
