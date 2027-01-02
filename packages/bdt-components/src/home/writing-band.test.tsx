import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderOnPhone } from "../test-support/phone";
import { article, link, note } from "../test-support/posts";
import { colours } from "../tokens/tokens";
import { WritingBand } from "./writing-band";
import "../tokens/tokens.css";

describe("WritingBand", () => {
  it("links the whole of each block to its Post, saying what was done and when", () => {
    render(<WritingBand posts={[article, link, note]} />);

    expect(
      screen
        .getAllByRole("link")
        .map((block) => [block.textContent, block.getAttribute("href")]),
    ).toEqual([
      [
        "Wrote · Mon 15 Feb 2016A walk by the canal",
        "/writing/a-walk-by-the-canal/",
      ],
      ["Linked · Sun 3 Jan 2016How to tidy sheds", "/writing/tidy-sheds/"],
      ["Noted · Thu 31 Dec 2015Milk", "/writing/milk/"],
    ]);
  });

  it("names an untitled Post", () => {
    render(
      <WritingBand
        posts={[{ ...note, title: null, name: "We’re out of milk." }]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "We’re out of milk." }),
    ).toBeInTheDocument();
  });

  it("underlines only the name of the Post the keyboard is on", async () => {
    render(<WritingBand posts={[article, note]} />);

    await userEvent.tab();

    const underline = { textDecorationLine: "underline" };
    expect(screen.getByText(article.name)).toHaveStyle(underline);
    expect(screen.getByText(note.name)).not.toHaveStyle(underline);
  });

  it("stacks the credits above the name", () => {
    render(<WritingBand posts={[article]} />);

    expect(screen.getByText(article.name).parentElement).toHaveStyle({
      flexDirection: "column",
    });
  });

  it("is on Writing's spot", () => {
    render(<WritingBand posts={[article]} />);

    expect(screen.getByRole("link")).toHaveStyle({
      backgroundColor: colours.spotWriting,
    });
  });

  it("stacks its blocks on a phone, and sets them side by side above that", () => {
    const bandAt = (width: number) =>
      renderOnPhone(
        <WritingBand posts={[article, note]} />,
        width,
      ).getAllByRole("link")[0]!.parentElement;

    expect(bandAt(599)).toHaveStyle({ flexDirection: "column" });
    expect(bandAt(600)).not.toHaveStyle({ flexDirection: "column" });
  });

  it("is nothing without Posts", () => {
    const { container } = render(<WritingBand posts={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
