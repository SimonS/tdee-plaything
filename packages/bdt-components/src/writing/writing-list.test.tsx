import { render, screen, within } from "@testing-library/react";
import type { Article, Link, Note } from "@tdee/data-wranglers/src/writing";
import { columnCount } from "../test-support/columns";
import { renderOnPhone } from "../test-support/phone";
import { WritingList } from "./writing-list";

const article: Article = {
  kind: "article",
  title: "A walk by the canal",
  name: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  address: "/writing/a-walk-by-the-canal/",
  date: "2016-02-15T10:00:00",
  html: "<p>We walked for an hour. Then home.</p>",
  subjects: [],
  tags: [],
  summary: "We walked for an hour.",
};

const link: Link = {
  kind: "link",
  title: "How to tidy sheds",
  name: "How to tidy sheds",
  slug: "tidy-sheds",
  address: "/writing/tidy-sheds/",
  date: "2016-01-03T10:00:00",
  html: "<p>So tidy.</p>",
  subjects: [],
  tags: [],
  away: {
    address: "https://sheds.example.com/tidy/",
    domain: "sheds.example.com",
  },
  remark: "So tidy.",
};

const note: Note = {
  kind: "note",
  title: "Milk",
  name: "Milk",
  slug: "milk",
  address: "/writing/milk/",
  date: "2015-12-31T10:00:00",
  html: "<p>We’re out of milk.</p>",
  subjects: [],
  tags: [],
  text: "We’re out of milk.",
};

const years = [
  { year: "2016", posts: [article, link] },
  { year: "2015", posts: [note] },
];

const rowOf = (text: string) => within(screen.getByText(text).closest("li")!);

describe("WritingList", () => {
  it("lists the Posts under a heading for each year", () => {
    render(<WritingList years={years} />);

    const [first, second, ...others] = screen.getAllByRole("region");
    expect(first).toHaveAccessibleName("2016");
    expect(
      within(first!)
        .getAllByRole("listitem")
        .map((row) => row.querySelector("time")?.dateTime),
    ).toEqual([article.date, link.date]);
    expect(second).toHaveAccessibleName("2015");
    expect(within(second!).getAllByRole("listitem")).toHaveLength(1);
    expect(others).toEqual([]);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["2016", "2015"]);
  });

  it.each([
    ["We walked for an hour.", "15 Feb", article.address],
    ["So tidy.", "3 Jan", link.address],
    ["We’re out of milk.", "31 Dec", note.address],
  ])("links the date beside “%s” to the Post", (text, date, address) => {
    render(<WritingList years={years} />);

    expect(rowOf(text).getByRole("link", { name: date })).toHaveAttribute(
      "href",
      address,
    );
  });

  it("shows an Article's title, linked to it, and its summary", () => {
    render(<WritingList years={years} />);
    const row = rowOf("We walked for an hour.");

    expect(row.getByRole("heading", { level: 3 })).toHaveTextContent(
      "A walk by the canal",
    );
    expect(
      row.getByRole("link", { name: "A walk by the canal" }),
    ).toHaveAttribute("href", article.address);
  });

  it("shows a Link's title, linked to the other site, its domain and its remark", () => {
    render(<WritingList years={years} />);
    const row = rowOf("So tidy.");

    expect(row.getByRole("heading", { level: 3 })).toBeInTheDocument();
    expect(
      row.getByRole("link", { name: "How to tidy sheds (on another site)" }),
    ).toHaveAttribute("href", link.away.address);
    expect(row.getByText("sheds.example.com")).toBeInTheDocument();
  });

  it("leaves no gap for the remark of a Link without one", () => {
    render(
      <WritingList
        years={[{ year: "2016", posts: [{ ...link, remark: "" }] }]}
      />,
    );

    expect(screen.getAllByRole("paragraph").map((p) => p.textContent)).toEqual([
      "sheds.example.com",
    ]);
  });

  it("shows a Note as its text alone", () => {
    render(<WritingList years={years} />);

    expect(rowOf("We’re out of milk.").queryByRole("heading")).toBeNull();
    expect(screen.queryByText("Milk")).toBeNull();
  });

  it("puts the date beside the Post, and above it on a phone", () => {
    render(<WritingList years={years} />);
    const phone = renderOnPhone(<WritingList years={years} />);

    expect(columnCount(screen.getAllByRole("listitem")[0]!)).toBe(2);
    expect(columnCount(phone.getAllByRole("listitem")[0]!)).toBe(1);
  });

  it("sets an Article's title smaller on a phone", () => {
    const sizeOf = (title: HTMLElement) =>
      parseFloat(getComputedStyle(title).fontSize);
    const name = "A walk by the canal";
    render(<WritingList years={years} />);
    const phone = renderOnPhone(<WritingList years={years} />);

    const onPhone = sizeOf(phone.getByRole("heading", { name }));
    expect(onPhone).toBeGreaterThan(0);
    expect(onPhone).toBeLessThan(sizeOf(screen.getByRole("heading", { name })));
  });
});
