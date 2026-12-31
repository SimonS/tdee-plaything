import { render, screen, within } from "@testing-library/react";
import { FilmEntry } from "./film-entry";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const film: FilmSummary = {
  day: "2024-01-15",
  filmTitle: "Test Film",
  year: 2024,
  rating: 4,
  reviewLink: "https://letterboxd.com/review",
  hasReview: true,
  meta: { image: "https://image.tmdb.org/t/p/w154/poster.jpg" },
};

describe("FilmEntry", () => {
  it("shows TMDB's 342px poster, big enough for a grid column", () => {
    render(<FilmEntry film={film} />);

    expect(
      screen.getByRole("img", { name: "Poster for 'Test Film'" }),
    ).toHaveAttribute("src", "https://image.tmdb.org/t/p/w342/poster.jpg");
  });

  it("keeps a poster URL that isn't TMDB's 154px size", () => {
    const image = "https://example.com/poster.jpg";
    render(<FilmEntry film={{ ...film, meta: { image } }} />);

    expect(
      screen.getByRole("img", { name: "Poster for 'Test Film'" }),
    ).toHaveAttribute("src", image);
  });

  it("tints the poster into the films spot", () => {
    render(<FilmEntry film={film} />);

    expect(
      screen.getByRole("img", { name: "Poster for 'Test Film'" }),
    ).toHaveStyle({ filter: "url(#tint-films)" });
  });

  it.each([null, ""])(
    "draws a clapperboard, named for the film, for a poster of %j",
    (image) => {
      const { container } = render(
        <FilmEntry film={{ ...film, meta: { image } }} />,
      );
      const fallback = screen.getByRole("img", {
        name: "No poster for 'Test Film'",
      });

      expect(fallback.querySelector("path")!.getAttribute("d")).toMatch(
        /^M4\.1 10\.2h15\.8v9\.7/,
      );
      expect(fallback).toHaveStyle({ width: "112px", aspectRatio: "2 / 3" });
      expect(container.querySelector("img")).toBeNull();
    },
  );

  it("titles the entry with the film and its year, the year set apart", () => {
    render(<FilmEntry film={film} />);
    const heading = screen.getByRole("heading", { level: 2 });

    expect(heading).toHaveTextContent(/^Test Film 2024$/);
    expect(within(heading).getByText("2024")).not.toBe(heading);
  });

  it("credits when it was watched, with the films square", () => {
    render(<FilmEntry film={film} />);
    const line = screen.getByRole("paragraph");

    expect(line).toHaveTextContent(/^Watched · Mon 15 Jan 2024$/);
    expect(line.querySelector("[aria-hidden=true]")).toHaveStyle({
      backgroundColor: colours.spotFilms,
    });
  });

  it("dates the entry by its day alone", () => {
    render(<FilmEntry film={film} />);

    expect(screen.getByText("Mon 15 Jan 2024")).toHaveAttribute(
      "datetime",
      "2024-01-15",
    );
  });

  it("shows the rating as squares", () => {
    render(<FilmEntry film={film} />);

    expect(
      screen.getByRole("img", { name: "Rated 4 out of 5" }),
    ).toBeInTheDocument();
  });

  it("links to the review when there is one", () => {
    render(<FilmEntry film={film} />);

    expect(
      screen.getByRole("link", { name: "I wrote some thoughts on Letterboxd" }),
    ).toHaveAttribute("href", "https://letterboxd.com/review");
  });

  it("has no review link without a review", () => {
    render(<FilmEntry film={{ ...film, hasReview: false }} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
