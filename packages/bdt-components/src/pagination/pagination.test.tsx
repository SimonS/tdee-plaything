import { render, screen } from "@testing-library/react";
import { renderOnPhone } from "../test-support/phone";
import { Pagination } from "./pagination";
import "../tokens/tokens.css";

const linksOn = (page: number, lastPage = 9) => {
  render(<Pagination urlRoot="/foo/page" page={page} lastPage={lastPage} />);
  return screen
    .queryAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);
};

describe("Pagination", () => {
  it("links to the pages either side and at both ends", () => {
    expect(linksOn(5)).toEqual([
      ["Newest", "/foo/page/1/"],
      ["←Newer", "/foo/page/4/"],
      ["Older→", "/foo/page/6/"],
      ["Oldest", "/foo/page/9/"],
    ]);
  });

  it("goes only older from the first page", () => {
    expect(linksOn(1)).toEqual([
      ["Older→", "/foo/page/2/"],
      ["Oldest", "/foo/page/9/"],
    ]);
  });

  it("goes only newer from the last page", () => {
    expect(linksOn(9)).toEqual([
      ["Newest", "/foo/page/1/"],
      ["←Newer", "/foo/page/8/"],
    ]);
  });

  it("has nowhere to go from a list's only page", () => {
    expect(linksOn(1, 1)).toEqual([]);
  });

  it("says which page this is, and of how many", () => {
    linksOn(5);

    expect(screen.getByRole("paragraph")).toHaveTextContent(/^5 of 9$/);
  });

  it.each([1, 5, 9])("keeps the position in the middle on page %i", (page) => {
    linksOn(page);

    expect(screen.getByRole("paragraph")).toHaveStyle({ gridColumn: "2" });
  });

  it("is a landmark of its own, apart from the menu", () => {
    linksOn(5);

    expect(
      screen.getByRole("navigation", { name: "Pages" }),
    ).toBeInTheDocument();
  });

  it("leaves the arrows out of the links' names", () => {
    linksOn(5);

    expect(screen.getByRole("link", { name: "Newer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Older" })).toBeInTheDocument();
  });

  it("gives each link a target a thumb can hit", () => {
    linksOn(5);

    for (const link of screen.getAllByRole("link"))
      expect(link).toHaveStyle({ minHeight: "44px" });
  });

  it("sets the ends beside the steps, or below them on a phone", () => {
    const pagination = <Pagination urlRoot="/foo" page={5} lastPage={9} />;
    const directions = (page: Pick<typeof screen, "getByRole">) =>
      ["Newer", "Older"].map(
        (name) =>
          getComputedStyle(page.getByRole("link", { name }).parentElement!)
            .flexDirection,
      );

    render(pagination);
    expect(directions(screen)).toEqual(["row", "row"]);
    expect(directions(renderOnPhone(pagination))).toEqual([
      "column-reverse",
      "column",
    ]);
  });
});
