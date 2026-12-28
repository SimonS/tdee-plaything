import { render } from "@testing-library/react";
import { renderOnPhone } from "../test-support/phone";
import Nav, { sectionFor } from "./nav";

describe("Nav", () => {
  it("links to every section in order", () => {
    const { getAllByRole } = render(<Nav />);
    expect(
      getAllByRole("link").map((link) => [
        link.textContent,
        link.getAttribute("href"),
      ]),
    ).toEqual([
      ["Everything", "/lifelog/"],
      ["Films", "/films/"],
      ["Podcasts", "/podcasts/"],
      ["Activities", "/activities/"],
      ["Weigh ins", "/weight/"],
      ["Now", "/now/"],
    ]);
  });

  it("marks only the current section's link as the current page", () => {
    const { getAllByRole } = render(<Nav current="podcasts" />);
    expect(
      getAllByRole("link")
        .filter((link) => link.getAttribute("aria-current") === "page")
        .map((link) => link.textContent),
    ).toEqual(["Podcasts"]);
  });

  it("marks no link as current when given no section", () => {
    const { container } = render(<Nav />);
    expect(container.querySelector("[aria-current]")).toBeNull();
  });

  it.each([
    ["Everything", "var(--ink)"],
    ["Films", "var(--spot-films)"],
    ["Podcasts", "var(--spot-podcasts)"],
    ["Activities", "var(--spot-activities)"],
    ["Weigh ins", "var(--spot-weigh-ins)"],
    ["Now", "var(--muted)"],
  ])("colours %s with %s", (label, colour) => {
    const { getByRole } = render(<Nav />);
    expect(
      getByRole("link", { name: label }).style.getPropertyValue("--nav-spot"),
    ).toBe(colour);
  });

  it.each([
    [320, 2],
    [353, 2],
    [354, 3],
    [390, 3],
  ])("on a %ipx screen, sets %i links to a row", (width, columns) => {
    const list = renderOnPhone(<Nav />, width).getByRole("list");
    expect(
      list.ownerDocument.defaultView!.getComputedStyle(list)
        .gridTemplateColumns,
    ).toMatch(new RegExp(`^repeat\\(${columns},`));
  });
});

describe("sectionFor", () => {
  it.each([
    ["/lifelog/", "everything"],
    ["/lifelog/page/3/", "everything"],
    ["/films/", "films"],
    ["/films/page/2/", "films"],
    ["/podcasts/", "podcasts"],
    ["/activities/page/12/", "activities"],
    ["/weight/", "weigh-ins"],
    ["/now/", "now"],
    ["/films", "films"],
  ])("puts %s in %s", (pathname, section) => {
    expect(sectionFor(pathname)).toBe(section);
  });

  it.each(["/", "/blog/", "/blog/2026/12/a-post/", "/about/", "/filmsy/"])(
    "puts %s in no section",
    (pathname) => {
      expect(sectionFor(pathname)).toBeUndefined();
    },
  );
});
