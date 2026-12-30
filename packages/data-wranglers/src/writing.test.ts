import type { WPPost } from "@tdee/types/src/bdt";
import writingOf from "./writing";

const post = (changes: Partial<WPPost> = {}): WPPost => ({
  id: "post-1",
  title: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  date: "2016-02-15T10:00:00",
  excerpt: "<p>An excerpt.</p>",
  content: "<p>We walked for an hour.</p>",
  tags: { nodes: [] },
  categories: { nodes: [] },
  ...changes,
});

describe("writingOf", () => {
  it("gives each Post's title, name, address, date and HTML, in the order given", () => {
    expect(
      writingOf([
        post(),
        post({
          title: "Second",
          slug: "second",
          date: "2015-01-01T09:00:00",
          content: "<p>Another.</p>",
        }),
      ]),
    ).toMatchObject([
      {
        title: "A walk by the canal",
        name: "A walk by the canal",
        slug: "a-walk-by-the-canal",
        address: "/writing/a-walk-by-the-canal/",
        date: "2016-02-15T10:00:00",
        html: "<p>We walked for an hour.</p>",
      },
      { name: "Second", address: "/writing/second/" },
    ]);
  });

  it("names an untitled Post by the first 7 words of its text", () => {
    const [untitled] = writingOf([
      post({
        title: null,
        content:
          '<p>Can&#8217;t beat <a href="https://example.com">a long walk</a></p>\n<p>on a cold day.</p>',
      }),
    ]);

    expect(untitled).toMatchObject({
      title: null,
      name: "Can’t beat a long walk on a…",
    });
  });

  it("names an untitled Post of 7 words or fewer by all of them", () => {
    const content = "\n<p>One two three<br />\n  four five six seven</p>\n";

    expect(writingOf([post({ title: null, content })])).toMatchObject([
      { name: "One two three four five six seven" },
    ]);
  });

  it("gives a Post with neither a title nor content an empty name and HTML", () => {
    expect(writingOf([post({ title: null, content: null })])).toMatchObject([
      { title: null, name: "", html: "" },
    ]);
  });

  it("gives each Post's neighbours, leaving out those the newest and oldest don't have", () => {
    const writing = writingOf(
      ["newest", "middle", "oldest"].map((slug) =>
        post({ slug, title: `The ${slug}` }),
      ),
    );

    expect(
      writing.map(({ newer, older }) => [newer?.name, older?.name]),
    ).toEqual([
      [undefined, "The middle"],
      ["The newest", "The oldest"],
      ["The middle", undefined],
    ]);
    expect(writing[1]).toMatchObject({
      newer: { address: "/writing/newest/" },
      older: { address: "/writing/oldest/" },
    });
  });

  const linkingTo = (href: string) => {
    const [first] = writingOf([
      post({ content: `<p>See <a href="${href}">this</a>.</p>` }),
      post({ slug: "how-i-pack", title: "How I pack" }),
      post({ slug: "news-★-from-home", title: "News ★ from home" }),
    ]);
    return /href="([^"]*)"/.exec(first!.html)?.[1];
  };

  it.each(["http", "https"])(
    "points a link to another Post's WordPress address, over %s, at its own",
    (protocol) => {
      expect(
        linkingTo(`${protocol}://breakfastdinnertea.co.uk/2020/08/how-i-pack/`),
      ).toBe("/writing/how-i-pack/");
    },
  );

  it.each([
    ["without its last slash", "how-i-pack", "/writing/how-i-pack/"],
    ["to one of its headings", "how-i-pack/#bags", "/writing/how-i-pack/#bags"],
    [
      "with encoded characters",
      "news-%e2%98%85-from-home/",
      "/writing/news-%E2%98%85-from-home/",
    ],
  ])("points a link to another Post %s at its own", (_, end, address) => {
    expect(linkingTo(`https://breakfastdinnertea.co.uk/2020/08/${end}`)).toBe(
      address,
    );
  });

  it.each([
    "https://example.com/2020/08/how-i-pack/",
    "https://playground.breakfastdinnertea.co.uk/weight/",
    "https://gatsby.breakfastdinnertea.co.uk/2020/08/how-i-pack/",
    "https://breakfastdinnertea.co.uk/wp-json/wp/v2/posts",
    "https://breakfastdinnertea.co.uk/2020/08/never-published/",
    "https://breakfastdinnertea.co.uk/2020/08/up-by-100%/",
    "https://example.com/?from=https://breakfastdinnertea.co.uk/2020/08/how-i-pack/",
    "#bags",
  ])("leaves a link to %s as it is", (href) => {
    expect(linkingTo(href)).toBe(href);
  });

  it("encodes a slug's special characters in its address", () => {
    expect(writingOf([post({ slug: "news-★-from-home" })])).toMatchObject([
      {
        slug: "news-★-from-home",
        address: "/writing/news-%E2%98%85-from-home/",
      },
    ]);
  });
});
