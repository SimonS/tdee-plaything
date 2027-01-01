import { render, screen } from "@testing-library/react";
import { colours } from "../tokens/tokens";
import { TagMasthead } from "./tag-masthead";
import "../tokens/tokens.css";

const renderFor = (slug: string) =>
  render(
    <TagMasthead tag={{ name: "A tag", slug, address: `/tags/${slug}/` }} />,
  );

const links = () =>
  screen
    .getAllByRole("link")
    .map((link) => [link.textContent, link.getAttribute("href")]);

describe("TagMasthead", () => {
  it("titles the page with the Tag's name", () => {
    renderFor("boats");

    expect(
      screen.getByRole("heading", { level: 1, name: "A tag" }),
    ).toBeInTheDocument();
  });

  it("links the running Tag to all Tags and to Activities", () => {
    renderFor("running");

    expect(links()).toEqual([
      ["All tags", "/tags/"],
      ["Activities", "/activities/"],
    ]);
  });

  it("marks the link to Activities with its pink square", () => {
    renderFor("running");

    expect(
      screen
        .getByRole("link", { name: "Activities" })
        .querySelector("[aria-hidden=true]"),
    ).toHaveStyle({ backgroundColor: colours.spotActivities });
  });

  it("links any other Tag only to all Tags", () => {
    renderFor("boats");

    expect(links()).toEqual([["All tags", "/tags/"]]);
  });
});
