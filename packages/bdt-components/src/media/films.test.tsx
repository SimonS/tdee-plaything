import { act, render, screen } from "@testing-library/react";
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
      "Click a day or a week to show the films watched",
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
      "Click a day or a week to show the films watched",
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

  it("heads a week with its first and last days", () => {
    render(<Films />);
    act(() =>
      filmsStore.set({
        selected: "2025-03-10",
        until: "2025-03-16",
        status: "loaded",
        entries: mockFilms,
      }),
    );
    expect(
      screen.getByRole("heading", { name: "10–16 Mar 2025" }),
    ).toBeInTheDocument();
  });

  describe("when a selection loads", () => {
    const scrollIntoView = vi.fn();
    const filmsAt = (top: number, bottom: number) =>
      vi
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockReturnValue({ top, bottom } as DOMRect);
    const { innerHeight } = window;
    const load = (status: "loading" | "loaded") =>
      act(() =>
        filmsStore.set({ selected: "2022-01-01", status, entries: [] }),
      );

    beforeEach(() => {
      scrollIntoView.mockReset();
      Element.prototype.scrollIntoView = scrollIntoView;
    });
    afterEach(() => vi.restoreAllMocks());

    it("scrolls to films below the screen, once they're there", () => {
      filmsAt(innerHeight, innerHeight + 100);
      render(<Films />);

      load("loading");
      expect(scrollIntoView).not.toHaveBeenCalled();
      load("loaded");
      expect(scrollIntoView).toHaveBeenCalledOnce();
    });

    it("stays put when all the films are on screen", () => {
      filmsAt(innerHeight - 100, innerHeight);
      render(<Films />);

      load("loaded");

      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("stays put when films that run off the screen start in its top half", () => {
      filmsAt(innerHeight / 2, innerHeight + 1);
      render(<Films />);

      load("loaded");

      expect(scrollIntoView).not.toHaveBeenCalled();
    });

    it("scrolls to films that run off the screen from its lower half", () => {
      filmsAt(innerHeight / 2 + 1, innerHeight + 1);
      render(<Films />);

      load("loaded");

      expect(scrollIntoView).toHaveBeenCalledOnce();
    });

    it("stays put on a page that opens with films already loaded", () => {
      filmsAt(innerHeight, innerHeight + 100);
      load("loaded");

      render(<Films />);

      expect(scrollIntoView).not.toHaveBeenCalled();
    });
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
      "Couldn't load these films. Try again.",
    );
    expect(container).not.toHaveTextContent("No films watched");
  });
});
