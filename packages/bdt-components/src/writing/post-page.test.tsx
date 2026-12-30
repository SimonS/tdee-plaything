import { render, screen } from "@testing-library/react";
import type { Post } from "@tdee/data-wranglers/src/writing";
import { renderOnPhone } from "../test-support/phone";
import { PostPage } from "./post-page";

const post: Post = {
  title: "A walk by the canal",
  name: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  address: "/writing/a-walk-by-the-canal/",
  date: "2016-02-15T10:00:00",
  html: "<p>We walked for <em>an hour</em>.</p>",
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

  it("gives an untitled Post no heading", () => {
    render(<PostPage post={{ ...post, title: null }} />);

    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Mon 15 Feb 2016")).toBeInTheDocument();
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
