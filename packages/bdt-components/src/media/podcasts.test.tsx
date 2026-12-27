import { act, render } from "@testing-library/react";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { podcasts as podcastsStore } from "../stores/podcasts";
import Podcasts from "./podcasts";

describe("Podcasts", () => {
  const pods: PodcastSummary[] = [
    {
      listenDate: "2022-01-01",
      podcastTitle: "Podcast #1",
      episodeURL: "",
      feedTitle: "Podcast",
      feedImage: "",
    },
    {
      listenDate: "2022-01-01",
      podcastTitle: "Podcast #2",
      episodeURL: "",
      feedTitle: "Podcast",
      feedImage: "",
    },
  ];

  beforeEach(() => podcastsStore.set({ status: "idle", entries: [] }));

  it("shows instructional text before selection", () => {
    const { container } = render(<Podcasts />);
    expect(container).toHaveTextContent(
      "Click a day or a week to show the podcasts listened to",
    );
  });

  it("displays the selected day's podcasts once loaded", () => {
    const { container } = render(<Podcasts />);
    act(() =>
      podcastsStore.set({
        selected: "2022-01-01",
        status: "loaded",
        entries: pods,
      }),
    );
    expect(container).not.toHaveTextContent(
      "Click a day or a week to show the podcasts listened to",
    );
    expect(container).toHaveTextContent("Podcast #1");
    expect(container).toHaveTextContent("Podcast #2");
  });

  it("lays the selected day's podcasts out in the grid", () => {
    const { container } = render(<Podcasts />);
    act(() =>
      podcastsStore.set({
        selected: "2022-01-01",
        status: "loaded",
        entries: pods,
      }),
    );
    const grid = container.querySelector(".grid");
    expect(grid?.querySelectorAll(":scope > article")).toHaveLength(2);
  });

  it("displays message when no podcasts listened to", () => {
    const { container } = render(<Podcasts />);
    act(() =>
      podcastsStore.set({
        selected: "2022-01-01",
        status: "loaded",
        entries: [],
      }),
    );
    expect(container).toHaveTextContent("No listens recorded");
  });

  it("displays current date", () => {
    const { container } = render(<Podcasts />);
    act(() =>
      podcastsStore.set({
        selected: "2022-01-01",
        status: "loaded",
        entries: [],
      }),
    );
    expect(container.querySelector("h2")).toHaveTextContent(/^Sat 1 Jan 2022$/);
  });

  it("says the day is loading while its podcasts are fetched", () => {
    const { container } = render(<Podcasts />);
    act(() =>
      podcastsStore.set({
        selected: "2022-01-01",
        status: "loading",
        entries: [],
      }),
    );
    expect(container.querySelector("h2")).toHaveTextContent(/^Sat 1 Jan 2022$/);
    expect(container).toHaveTextContent("Loading…");
    expect(container).not.toHaveTextContent("No listens recorded");
  });

  it("says the day's podcasts couldn't be loaded when the fetch fails", () => {
    const { container } = render(<Podcasts />);
    act(() =>
      podcastsStore.set({
        selected: "2022-01-01",
        status: "error",
        entries: [],
      }),
    );
    expect(container).toHaveTextContent(
      "Couldn't load these podcasts. Try again.",
    );
    expect(container).not.toHaveTextContent("No listens recorded");
  });
});
