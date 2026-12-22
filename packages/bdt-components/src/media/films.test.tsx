import { act, render } from "@testing-library/react";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { films as filmsStore } from "../stores/films";
import Films from "./films";

const mockFilms: FilmSummary[] = [
  {
    watchedDate: "2022-01-01",
    hasReview: true,
    filmTitle: "Film #1",
    year: 2021,
    rating: 3,
    reviewLink: "",
    meta: { image: "" },
  },
  {
    watchedDate: "2022-01-01",
    hasReview: true,
    filmTitle: "Film #2",
    year: 2020,
    rating: 2,
    reviewLink: "",
    meta: { image: "" },
  },
];

describe("Films content", () => {
  beforeEach(() => filmsStore.set({ status: "idle", entries: [] }));

  it("shows instructional text before selection", () => {
    const { container } = render(<Films />);
    expect(container).toHaveTextContent(
      "Click a date to show films watched that day",
    );
  });

  it("displays the selected day's films once loaded", () => {
    const { container } = render(<Films />);
    act(() =>
      filmsStore.set({
        selected: "2022-01-01",
        status: "loaded",
        entries: mockFilms,
      }),
    );
    expect(container).not.toHaveTextContent(
      "Click a date to show films watched that day",
    );
    expect(container).toHaveTextContent("Film #1");
    expect(container).toHaveTextContent("Film #2");
  });

  it("lays the selected day's films out in the grid", () => {
    const { container } = render(<Films />);
    act(() =>
      filmsStore.set({
        selected: "2022-01-01",
        status: "loaded",
        entries: mockFilms,
      }),
    );
    const grid = container.querySelector(".grid");
    expect(grid?.querySelectorAll(":scope > article")).toHaveLength(2);
  });

  it("displays message when no films watched", () => {
    const { container } = render(<Films />);
    act(() =>
      filmsStore.set({ selected: "2022-01-01", status: "loaded", entries: [] }),
    );
    expect(container).toHaveTextContent("No films watched");
  });

  it("displays current date", () => {
    const { container } = render(<Films />);
    act(() =>
      filmsStore.set({ selected: "2022-01-01", status: "loaded", entries: [] }),
    );
    expect(container.querySelector("h2")).toHaveTextContent(/^Sat 1 Jan 2022$/);
  });

  it("says the day is loading while its films are fetched", () => {
    const { container } = render(<Films />);
    act(() =>
      filmsStore.set({
        selected: "2022-01-01",
        status: "loading",
        entries: [],
      }),
    );
    expect(container.querySelector("h2")).toHaveTextContent(/^Sat 1 Jan 2022$/);
    expect(container).toHaveTextContent("Loading…");
    expect(container).not.toHaveTextContent("No films watched");
  });

  it("says the day's films couldn't be loaded when the fetch fails", () => {
    const { container } = render(<Films />);
    act(() =>
      filmsStore.set({ selected: "2022-01-01", status: "error", entries: [] }),
    );
    expect(container).toHaveTextContent(
      "Couldn't load this day's films. Try again.",
    );
    expect(container).not.toHaveTextContent("No films watched");
  });
});
