import { render, screen } from "@testing-library/react";
import { TagMasthead } from "./tag-masthead";

const linksFor = (slug: string) => {
  render(
    <TagMasthead tag={{ name: "A tag", slug, address: `/tags/${slug}/` }} />,
  );
  return screen
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);
};

describe("TagMasthead", () => {
  it("titles the page with the Tag's name", () => {
    linksFor("boats");

    expect(
      screen.getByRole("heading", { level: 1, name: "A tag" }),
    ).toBeInTheDocument();
  });

  it("links the running Tag to all Tags and to its runs in Activities", () => {
    expect(linksFor("running")).toEqual([
      ["All tags", "/tags/"],
      ["Runs in Activities", "/activities/"],
    ]);
  });

  it("links any other Tag only to all Tags", () => {
    expect(linksFor("boats")).toEqual([["All tags", "/tags/"]]);
  });
});
