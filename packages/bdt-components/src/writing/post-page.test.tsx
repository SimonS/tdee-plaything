import { render, screen, within } from "@testing-library/react";
import type { Article, Link } from "@tdee/data-wranglers/src/writing";
import { renderOnPhone } from "../test-support/phone";
import { PostPage } from "./post-page";

const post: Article = {
  kind: "article",
  title: "A walk by the canal",
  name: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  address: "/writing/a-walk-by-the-canal/",
  date: "2016-02-15T10:00:00",
  html: "<p>We walked for <em>an hour</em>.</p>",
  summary: "We walked for an hour.",
  subjects: [],
  tags: [],
  newer: { name: "The newer one", address: "/writing/the-newer-one/" },
  older: { name: "The older one", address: "/writing/the-older-one/" },
};

describe("PostPage", () => {
  it("shows the title, the date and the text", () => {
    render(<PostPage post={post} />);

    expect(
      screen.getByRole("heading", { level: 1, name: "A walk by the canal" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Mon 15 Feb 2016")).toBeInTheDocument();
    expect(screen.getByText("an hour").tagName).toBe("EM");
  });

  it("links to each of the Post's Subjects after the date", () => {
    render(
      <PostPage
        post={{
          ...post,
          subjects: [
            {
              name: "Boats",
              slug: "boats",
              address: "/writing/subjects/boats/",
            },
            {
              name: "Locks",
              slug: "locks",
              address: "/writing/subjects/locks/",
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("Mon 15 Feb 2016").parentElement).toHaveTextContent(
      /^Mon 15 Feb 2016 · Boats · Locks$/,
    );
    expect(screen.getByRole("link", { name: "Boats" })).toHaveAttribute(
      "href",
      "/writing/subjects/boats/",
    );
    expect(screen.getByRole("link", { name: "Locks" })).toHaveAttribute(
      "href",
      "/writing/subjects/locks/",
    );
  });

  it("shows only the date for a Post with no Subjects", () => {
    render(<PostPage post={post} />);

    expect(screen.getByText("Mon 15 Feb 2016").parentElement).toHaveTextContent(
      /^Mon 15 Feb 2016$/,
    );
  });

  it("links to each of the Post's Tags after the text", () => {
    render(
      <PostPage
        post={{
          ...post,
          tags: [
            { name: "Boats", slug: "boats", address: "/tags/boats/" },
            { name: "Locks", slug: "locks", address: "/tags/locks/" },
          ],
        }}
      />,
    );

    const tags = screen.getByRole("navigation", { name: "Tags" });
    expect(
      within(tags)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Boats", "/tags/boats/"],
      ["Locks", "/tags/locks/"],
    ]);
    expect(screen.getByText("an hour").compareDocumentPosition(tags)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it("shows nothing after the text of a Post with no Tags", () => {
    render(<PostPage post={post} />);

    expect(screen.queryByRole("navigation", { name: "Tags" })).toBeNull();
    expect(screen.getByRole("article").lastElementChild).toHaveTextContent(
      /^We walked for an hour\.$/,
    );
  });

  it("gives an untitled Post no heading", () => {
    render(<PostPage post={{ ...post, title: null }} />);

    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Mon 15 Feb 2016")).toBeInTheDocument();
  });

  it("links a Link's title to the other site", () => {
    const link: Link = {
      ...post,
      kind: "link",
      away: { address: "https://example.com/canals", domain: "example.com" },
      remark: "We walked for an hour.",
    };
    render(<PostPage post={link} />);

    expect(screen.getByRole("heading", { level: 1 })).toContainElement(
      screen.getByRole("link", {
        name: "A walk by the canal (on another site)",
      }),
    );
    expect(
      screen.getByRole("link", { name: /^A walk by the canal/ }),
    ).toHaveAttribute("href", "https://example.com/canals");
  });

  it("doesn't link the title of any other Post", () => {
    render(<PostPage post={post} />);

    expect(
      screen.queryByRole("link", { name: /A walk by the canal/ }),
    ).toBeNull();
  });

  it("links to the older and newer Posts by name", () => {
    render(<PostPage post={post} />);

    expect(
      screen.getByRole("link", { name: "Older The older one" }),
    ).toHaveAttribute("href", "/writing/the-older-one/");
    expect(
      screen.getByRole("link", { name: "Newer The newer one" }),
    ).toHaveAttribute("href", "/writing/the-newer-one/");
  });

  it("gives the newest Post only an older neighbour", () => {
    render(<PostPage post={{ ...post, newer: undefined }} />);

    expect(screen.getAllByRole("link")).toEqual([
      screen.getByRole("link", { name: /^Older/ }),
    ]);
  });

  it("keeps the oldest Post's only neighbour on the right", () => {
    render(<PostPage post={{ ...post, older: undefined }} />);

    const [newer, ...others] = screen.getAllByRole("link");
    expect(newer).toHaveAccessibleName("Newer The newer one");
    expect(newer).toHaveStyle({ gridColumn: "2", textAlign: "right" });
    expect(others).toEqual([]);
  });

  it("sets a title of 70 characters or more smaller", () => {
    const sizeOf = (length: number) => {
      const { unmount } = render(
        <PostPage post={{ ...post, title: "x".repeat(length) }} />,
      );
      const { fontSize } = getComputedStyle(screen.getByRole("heading"));
      unmount();
      return parseFloat(fontSize);
    };

    expect(sizeOf(69)).toBe(sizeOf(1));
    expect(sizeOf(70)).toBeLessThan(sizeOf(69));
    expect(sizeOf(70)).toBe(sizeOf(130));
  });

  it("sets the text smaller on a phone", () => {
    const sizeOf = (text: HTMLElement) =>
      parseFloat(getComputedStyle(text).fontSize);
    render(<PostPage post={post} />);
    const wide = sizeOf(screen.getByText(/^We walked for/));
    const phone = sizeOf(
      renderOnPhone(<PostPage post={post} />).getByText(/^We walked for/),
    );

    expect(phone).toBeGreaterThan(0);
    expect(phone).toBeLessThan(wide);
  });

  it("scrolls wide code inside its own block", () => {
    render(<PostPage post={{ ...post, html: "<pre>a long line</pre>" }} />);

    expect(screen.getByText("a long line")).toHaveStyle({ overflowX: "auto" });
  });
});
