import { render, screen } from "@testing-library/react";
import { Pagination } from "./pagination";
import "../tokens/tokens.css";

const names = ["Newest", "Newer", "Older", "Oldest"];

const linksOn = (page: number, lastPage = 9) => {
  render(<Pagination urlRoot="/foo/page" page={page} lastPage={lastPage} />);
  return names.flatMap((name) =>
    screen
      .queryAllByRole("link", { name })
      .map((link) => [name, link.getAttribute("href")]),
  );
};

describe("Pagination", () => {
  it("links to the pages either side and at both ends", () => {
    expect(linksOn(5)).toEqual([
      ["Newest", "/foo/page/1/"],
      ["Newer", "/foo/page/4/"],
      ["Older", "/foo/page/6/"],
      ["Oldest", "/foo/page/9/"],
    ]);
  });

  it("goes only older from the first page", () => {
    expect(linksOn(1)).toEqual([
      ["Older", "/foo/page/2/"],
      ["Oldest", "/foo/page/9/"],
    ]);
  });

  it("goes only newer from the last page", () => {
    expect(linksOn(9)).toEqual([
      ["Newest", "/foo/page/1/"],
      ["Newer", "/foo/page/8/"],
    ]);
  });

  it("has nowhere to go from a list's only page", () => {
    expect(linksOn(1, 1)).toEqual([]);
  });

  it("says which page this is, and of how many", () => {
    linksOn(5);

    expect(screen.getByRole("paragraph")).toHaveTextContent(/^5 of 9$/);
  });

  it("is a landmark of its own, apart from the menu", () => {
    linksOn(5);

    expect(
      screen.getByRole("navigation", { name: "Pages" }),
    ).toBeInTheDocument();
  });

  it("puts each link's name in a tooltip, as only its icon shows", () => {
    linksOn(5);

    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("title")),
    ).toEqual(names);
  });

  it("gives each link a target a thumb can hit", () => {
    linksOn(5);

    for (const link of screen.getAllByRole("link"))
      expect(link).toHaveStyle({ minHeight: "44px", width: "44px" });
  });
});
