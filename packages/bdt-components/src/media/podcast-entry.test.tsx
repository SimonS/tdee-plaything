import { render, screen } from "@testing-library/react";
import { PodcastEntry } from "./podcast-entry";
import type { PodcastSummary } from "@tdee/types/src/bdt";

const podcast: PodcastSummary = {
  listenDate: "2024-01-15T00:00:00",
  podcastTitle: "Test Episode",
  episodeURL: "https://example.com/ep1",
  feedTitle: "Test Podcast",
  feedImage: "https://example.com/artwork.png",
};

describe("PodcastEntry", () => {
  it("shows the feed's artwork, named for the feed", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByRole("img", { name: "Test Podcast" })).toHaveAttribute(
      "src",
      "https://example.com/artwork.png",
    );
  });

  it("tints the artwork into the podcasts spot", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByRole("img", { name: "Test Podcast" })).toHaveStyle({
      filter: "url(#tint-podcasts)",
    });
  });

  it("titles the entry with the episode", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      /^Test Episode$/,
    );
  });

  it("links the credits to the episode, by its feed's name", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByRole("link", { name: "Test Podcast" })).toHaveAttribute(
      "href",
      "https://example.com/ep1",
    );
  });

  it.each([null, ""])(
    "names the feed as plain text when the episode's URL is %j",
    (episodeURL) => {
      const { container } = render(
        <PodcastEntry podcast={{ ...podcast, episodeURL }} />,
      );

      expect(container.querySelector("a")).not.toBeInTheDocument();
      expect(screen.getByRole("paragraph")).toHaveTextContent(
        /^Listened · Mon 15 Jan 2024 · Test Podcast$/,
      );
    },
  );

  it("credits when it was heard, without a square", () => {
    render(<PodcastEntry podcast={podcast} />);
    const line = screen.getByRole("paragraph");

    expect(line).toHaveTextContent(
      /^Listened · Mon 15 Jan 2024 · Test Podcast$/,
    );
    expect(line.firstElementChild?.tagName).toBe("TIME");
  });
});
