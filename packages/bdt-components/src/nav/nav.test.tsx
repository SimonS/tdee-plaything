import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { columnCount } from "../test-support/columns";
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
      ["Everything", "/everything/"],
      ["Films", "/films/"],
      ["Podcasts", "/podcasts/"],
      ["Activities", "/activities/"],
      ["Weigh ins", "/weight/"],
      ["Writing", "/writing/"],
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
    ["Writing", "var(--spot-writing)"],
    ["Now", "var(--muted)"],
  ])("colours %s with %s", (label, colour) => {
    const { getByRole } = render(<Nav />);
    expect(
      getByRole("link", { name: label }).style.getPropertyValue("--nav-spot"),
    ).toBe(colour);
  });

  const coloursIn = (link: HTMLElement) =>
    [...link.querySelectorAll<HTMLElement>("[aria-hidden] *, [aria-hidden]")]
      .map((square) => square.style.backgroundColor)
      .filter(Boolean);

  it("marks Everything with the colours of the four logs, in the menu's order", () => {
    const { getByRole } = render(<Nav />);
    expect(coloursIn(getByRole("link", { name: "Everything" }))).toEqual([
      "var(--spot-films)",
      "var(--spot-podcasts)",
      "var(--spot-activities)",
      "var(--spot-weigh-ins)",
    ]);
  });

  it("marks every other section with one square of its colour", () => {
    const { getAllByRole } = render(<Nav />);
    const [, ...others] = getAllByRole("link");
    expect(others.map(coloursIn)).toEqual(
      others.map(() => ["var(--nav-spot)"]),
    );
  });

  it("underlines only the label of the link the keyboard is on", async () => {
    const { getByText } = render(<Nav />);
    await userEvent.tab();
    expect(getByText("Everything")).toHaveStyle({
      textDecorationLine: "underline",
    });
    expect(getByText("Films")).not.toHaveStyle({
      textDecorationLine: "underline",
    });
  });

  it.each([
    [320, 2],
    [383, 2],
    [384, 3],
    [390, 3],
  ])("on a %ipx screen, sets %i links to a row", (width, columns) => {
    const list = renderOnPhone(<Nav />, width).getByRole("list");
    expect(columnCount(list)).toBe(columns);
  });

  it.each([
    [320, ["Now"]],
    [599, ["Now"]],
    [600, []],
  ])("on a %ipx screen, takes %j out of the rows", (width, labels) => {
    const items = renderOnPhone(<Nav />, width).getAllByRole("listitem");
    expect(
      items
        .filter((item) => {
          const view = item.ownerDocument.defaultView!;
          return view.getComputedStyle(item).position === "absolute";
        })
        .map((item) => item.textContent),
    ).toEqual(labels);
  });
});

describe("sectionFor", () => {
  it.each([
    ["/everything/", "everything"],
    ["/everything/page/3/", "everything"],
    ["/films/", "films"],
    ["/films/page/2/", "films"],
    ["/podcasts/", "podcasts"],
    ["/activities/page/12/", "activities"],
    ["/weight/", "weigh-ins"],
    ["/writing/", "writing"],
    ["/writing/a-post/", "writing"],
    ["/writing/subjects/boats/", "writing"],
    ["/now/", "now"],
    ["/films", "films"],
  ])("puts %s in %s", (pathname, section) => {
    expect(sectionFor(pathname)).toBe(section);
  });

  it.each(["/", "/tags/", "/tags/boats/", "/about/", "/filmsy/"])(
    "puts %s in no section",
    (pathname) => {
      expect(sectionFor(pathname)).toBeUndefined();
    },
  );
});
