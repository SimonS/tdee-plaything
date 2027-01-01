import { render, screen } from "@testing-library/react";
import { article, link } from "../test-support/posts";
import { PostList } from "./post-list";

describe("PostList", () => {
  it("dates each Post with its year, linked to the Post", () => {
    render(<PostList posts={[article]} />);

    expect(screen.getByRole("link", { name: "15 Feb 2016" })).toHaveAttribute(
      "href",
      "/writing/a-walk-by-the-canal/",
    );
  });

  it("puts titles straight under the page's own", () => {
    render(<PostList posts={[article, link]} />);

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["A walk by the canal", "How to tidy sheds (on another site)"]);
  });
});
