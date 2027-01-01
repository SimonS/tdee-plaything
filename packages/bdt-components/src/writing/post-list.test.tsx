import { render, screen } from "@testing-library/react";
import type { Article } from "@tdee/data-wranglers/src/writing";
import { PostList } from "./post-list";

const post: Article = {
  kind: "article",
  title: "A walk by the canal",
  name: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  address: "/writing/a-walk-by-the-canal/",
  date: "2016-02-15T10:00:00",
  html: "<p>We walked for an hour.</p>",
  summary: "We walked for an hour.",
  subjects: [],
  tags: [],
};

describe("PostList", () => {
  it("dates each Post with its year, linked to the Post", () => {
    render(<PostList posts={[post]} />);

    expect(screen.getByRole("link", { name: "15 Feb 2016" })).toHaveAttribute(
      "href",
      "/writing/a-walk-by-the-canal/",
    );
  });

  it("puts titles straight under the page's own", () => {
    render(
      <PostList
        posts={[
          post,
          {
            ...post,
            kind: "link",
            name: "Tidy sheds",
            slug: "tidy-sheds",
            away: { address: "https://example.com/", domain: "example.com" },
            remark: "",
          },
        ]}
      />,
    );

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["A walk by the canal", "Tidy sheds (on another site)"]);
  });
});
