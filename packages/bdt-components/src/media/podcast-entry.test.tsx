import { render, screen } from "@testing-library/react";
import { PodcastEntry } from "./podcast-entry";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

const podcast: PodcastSummary = {
  day: "2024-01-15",
  podcastTitle: "Test Episode",
  episodeURL: "https://example.com/ep1",
  feedTitle: "Test Podcast",
  feedImage: "/artwork/show-320.avif",
  feedImageSrcSet: "/artwork/show-224.avif 224w, /artwork/show-320.avif 320w",
};

describe("PodcastEntry", () => {
  it("shows the feed's artwork, named for the feed", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByRole("img", { name: "Test Podcast" })).toHaveAttribute(
      "src",
      "/artwork/show-320.avif",
    );
  });

  it("offers the artwork's other sizes for a slot that's wider on a desktop", () => {
    render(<PodcastEntry podcast={podcast} />);
    const artwork = screen.getByRole("img", { name: "Test Podcast" });

    expect(artwork).toHaveAttribute(
      "srcset",
      "/artwork/show-224.avif 224w, /artwork/show-320.avif 320w",
    );
    expect(artwork).toHaveAttribute(
      "sizes",
      "(min-width: 1100px) 320px, (min-width: 600px) 572px, 112px",
    );
  });

  it("asks for the thumbnail's size at every width under a day", () => {
    render(<PodcastEntry podcast={podcast} underDay />);

    expect(screen.getByRole("img", { name: "Test Podcast" })).toHaveAttribute(
      "sizes",
      "112px",
    );
  });

  it("tints the artwork into the podcasts spot", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByRole("img", { name: "Test Podcast" })).toHaveStyle({
      filter: "url(#tint-podcasts)",
    });
  });

  it("draws headphones, named for the feed, when it has no artwork", () => {
    const { container } = render(
      <PodcastEntry podcast={{ ...podcast, feedImage: "" }} />,
    );
    const fallback = screen.getByRole("img", {
      name: "No artwork for Test Podcast",
    });

    expect(fallback.querySelector("path")!.getAttribute("d")).toMatch(
      /^M4 15a2 2 0 0 1 2 -2h1/,
    );
    expect(container.querySelector("img")).toBeNull();
  });

  it("names missing artwork for the episode when the feed has no name", () => {
    render(
      <PodcastEntry podcast={{ ...podcast, feedImage: "", feedTitle: "" }} />,
    );

    expect(
      screen.getByRole("img", { name: "No artwork for Test Episode" }),
    ).toBeInTheDocument();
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

  it("ends the credits at the date when the feed has no name", () => {
    render(<PodcastEntry podcast={{ ...podcast, feedTitle: "" }} />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByRole("paragraph")).toHaveTextContent(
      /^Listened · Mon 15 Jan 2024$/,
    );
  });

  it("credits when it was heard, with the podcasts square", () => {
    render(<PodcastEntry podcast={podcast} />);
    const line = screen.getByRole("paragraph");

    expect(line).toHaveTextContent(
      /^Listened · Mon 15 Jan 2024 · Test Podcast$/,
    );
    expect(line.querySelector("[aria-hidden=true]")).toHaveStyle({
      backgroundColor: colours.spotPodcasts,
    });
  });

  it("dates the entry by its day alone", () => {
    render(<PodcastEntry podcast={podcast} />);

    expect(screen.getByText("Mon 15 Jan 2024")).toHaveAttribute(
      "datetime",
      "2024-01-15",
    );
  });

  it("gives missing artwork the shape of the artwork", () => {
    render(<PodcastEntry podcast={{ ...podcast, feedImage: "" }} />);

    expect(screen.getByRole("img")).toHaveStyle({
      width: "112px",
      aspectRatio: "1",
    });
  });
});
