import { render, screen } from "@testing-library/react";
import type { TagInUse } from "@tdee/data-wranglers/src/writing";
import { renderOnPhone } from "../test-support/phone";
import { article } from "../test-support/posts";
import { TagIndex } from "./tag-index";

const tag = (name: string, count: number): TagInUse => ({
  name,
  slug: name,
  address: `/tags/${name}/`,
  posts: Array.from({ length: count }, () => article),
});

describe("TagIndex", () => {
  it("links to each Tag in the order given", () => {
    render(<TagIndex tags={[tag("boats", 1), tag("locks", 3)]} />);

    expect(
      screen
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["boats", "/tags/boats/"],
      ["locks", "/tags/locks/"],
    ]);
  });

  it("counts the Posts beside a Tag on two or more", () => {
    render(<TagIndex tags={[tag("boats", 1), tag("locks", 2)]} />);

    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["boats", "locks 2 posts"]);
  });

  const sizes = [
    [1, "1.375rem", "1.375rem"],
    [2, "2.25rem", "2rem"],
    [3, "3.25rem", "2.75rem"],
    [4, "3.25rem", "2.75rem"],
    [5, "4.75rem", "3.75rem"],
    [7, "4.75rem", "3.75rem"],
    [8, "8rem", "6rem"],
    [20, "8rem", "6rem"],
  ] as const;
  const inPixels = (size: string) => `${parseFloat(size) * 16}px`;

  it.each(sizes)(
    "sizes a Tag on %i Posts at %s, and %s on a phone",
    (count, wide, phone) => {
      const index = <TagIndex tags={[tag("boats", count)]} />;
      render(index);
      const name = screen.getByText("boats");
      const onPhone = renderOnPhone(index).getByText("boats");

      expect(getComputedStyle(name).fontSize).toBe(inPixels(wide));
      expect(getComputedStyle(onPhone).fontSize).toBe(inPixels(phone));
    },
  );
});
