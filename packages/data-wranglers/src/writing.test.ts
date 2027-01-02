import type { WPPost } from "@tdee/types/src/bdt";
import writingOf, {
  featuredIn,
  postsIn,
  subjects,
  tagsIn,
  yearsOf,
} from "./writing";

const post = (changes: Partial<WPPost> = {}): WPPost => ({
  title: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  date: "2016-02-15T10:00:00",
  content: "<p>We walked for an hour.</p>",
  tags: { nodes: [] },
  categories: { nodes: [] },
  postFormats: { nodes: [] },
  isSticky: false,
  ...changes,
});

const inFormat = (format: string, changes: Partial<WPPost> = {}) =>
  writingOf([
    post({
      postFormats: { nodes: [{ slug: `post-format-${format}` }] },
      ...changes,
    }),
  ])[0]!;

const inCategories = (...slugs: string[]) =>
  post({
    slug: slugs.join("-"),
    categories: { nodes: slugs.map((slug) => ({ name: slug, slug })) },
  });

const withTags = (slug: string, ...names: string[]) =>
  post({
    slug,
    tags: {
      nodes: names.map((name) => ({ name, slug: name.toLowerCase() })),
    },
  });

const link = (content: string, title: string | null = "Tidy sheds") =>
  inFormat("link", { title, content });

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

  it("makes a Post an Article when it has no format, or one that isn't for Links or Notes", () => {
    expect(writingOf([post()])[0]!.kind).toBe("article");
    expect(inFormat("gallery").kind).toBe("article");
  });

  it.each(["aside", "status"])(
    "makes a Post in the %s format a Note, with its whole text",
    (format) => {
      expect(
        inFormat(format, {
          content:
            "<style>p { color: red }</style><p>We&#8217;re   out of <em>milk</em>.</p>\n<p>Again.<br />\nTypical.</p>\n",
        }),
      ).toMatchObject({
        kind: "note",
        text: "We’re out of milk. Again. Typical.",
      });
    },
  );

  it("gives a Note with no words its title for its text", () => {
    expect(
      inFormat("aside", {
        title: "At the seaside",
        content: '<p><img src="https://example.com/sea.jpg" /></p>',
      }),
    ).toMatchObject({ text: "At the seaside" });
  });

  it("makes a Post in the link format a Link to the link that says so", () => {
    expect(
      link(
        '<p>By <a href="https://ann.example.com">Ann</a>.</p>\n<p><a href="https://www.sheds.example.com/tidy/">Link &#8211; Tidy sheds</a></p>\n<p>Via <a href="https://example.org">Bob</a>.</p>',
      ),
    ).toMatchObject({
      kind: "link",
      away: {
        address: "https://www.sheds.example.com/tidy/",
        domain: "sheds.example.com",
      },
    });
  });

  it.each(["LinkedIn", "The Link"])(
    "takes a Link's last link when none says it's the one, though one says %s",
    (words) => {
      expect(
        link(
          `<p><a href="https://example.com/a">${words}</a>, then <a href="https://my-www.example.org/b">sheds</a>.</p>`,
        ),
      ).toMatchObject({
        away: {
          address: "https://my-www.example.org/b",
          domain: "my-www.example.org",
        },
      });
    },
  );

  it.each([
    ["Pinboard", "https://example.org/pins"],
    ["my last one", "https://breakfastdinnertea.co.uk/2020/08/how-i-pack/"],
    ["my last one", "https://playground.breakfastdinnertea.co.uk/weight/"],
    ["my email", "mailto:someone@example.org"],
    ["above", "#above"],
  ])("doesn't take a link that says %s, to %s", (words, href) => {
    expect(
      link(
        `<p><a href="https://example.com/a">Sheds</a> and <a href="${href}">${words}</a>.</p>`,
      ),
    ).toMatchObject({ away: { address: "https://example.com/a" } });
  });

  it("makes a Link with no link to anyone else's page a Note", () => {
    expect(link("<p>What a good article.</p>")).toMatchObject({
      kind: "note",
      text: "What a good article.",
    });
  });

  const sheds = "https://example.com/sheds";

  it.each([
    ["a line of its own", `<p><a href="${sheds}">Link &#8211; Sheds</a></p>`],
    [
      "a line that starts with Link",
      `<p>Link: <a href="${sheds}">Sheds</a></p>`,
    ],
    [
      "a line of two links to the same page",
      `<p><a href="${sheds}">Link &#8211; </a><a href="${sheds}">Sheds</a></p>`,
    ],
  ])("leaves %s out of a Link's remark", (_, line) => {
    expect(
      link(
        `<p>Ann on <a href="${sheds}">sheds</a>.</p>\n<p>So tidy.</p>\n${line}\n`,
      ),
    ).toMatchObject({ remark: "Ann on sheds. So tidy." });
  });

  it.each([
    [`So tidy <a href="${sheds}">Link</a>.`, "So tidy"],
    [`So tidy <a href="${sheds}">Link</a>`, "So tidy"],
    [`Best .NET sheds <a href="${sheds}">Link</a>.`, "Best .NET sheds"],
    [`The Link I needed. <a href="${sheds}">Link</a>.`, "The Link I needed."],
    [`So tidy. <a href="${sheds}">Link.</a>`, "So tidy."],
  ])(
    "leaves the word Link and Pinboard's credit out of a remark",
    (words, remark) => {
      expect(
        link(
          `<p>${words}</p>\n<p><small><em>federated from <a href="https://example.org/pins">Pinboard</a></em></small></p>`,
        ),
      ).toMatchObject({ remark });
    },
  );

  it("keeps the ordinary word Link at the end of a remark", () => {
    expect(
      link(
        `<p>I always play as Link.</p>\n<p><a href="${sheds}">Link &#8211; Zelda</a></p>`,
      ),
    ).toMatchObject({ remark: "I always play as Link." });
  });

  it("keeps a line of a remark that has no Latin letters", () => {
    expect(
      link(`<p>ありがとう</p>\n<p><a href="${sheds}">Link</a></p>`),
    ).toMatchObject({ remark: "ありがとう" });
  });

  it("takes a link to a site whose name only ends like ours", () => {
    const address = "https://notbreakfastdinnertea.co.uk/sheds/";
    expect(link(`<p><a href="${address}">Link</a></p>`)).toMatchObject({
      kind: "link",
      away: { address, domain: "notbreakfastdinnertea.co.uk" },
    });
  });

  it("gives a Link that's only a link no remark", () => {
    expect(link(`<p><a href="${sheds}">Link</a>.</p>`)).toMatchObject({
      remark: "",
    });
  });

  it("titles an untitled Link by its link's words", () => {
    expect(
      link(`<p>TIL: <a href="${sheds}">Sheds can be tidy</a></p>`, null),
    ).toMatchObject({ title: "Sheds can be tidy", name: "Sheds can be tidy" });
    expect(
      link(
        `<p>So good.</p>\n<p><a href="${sheds}">Link &#8211; Tidy sheds</a></p>`,
        null,
      ),
    ).toMatchObject({ title: "Tidy sheds", name: "Tidy sheds" });
    expect(
      link(`<p>Play <a href="${sheds}">A Link to the Past</a>.</p>`, null),
    ).toMatchObject({ title: "A Link to the Past" });
  });

  it("names an untitled Link by its first words when its link only says Link", () => {
    expect(
      link(`<p>So tidy. <a href="${sheds}">Link</a></p>`, null),
    ).toMatchObject({ title: null, name: "So tidy. Link" });
  });

  it("gives each Post its Subjects, in their own order, and no other category", () => {
    const [several, none] = writingOf([
      inCategories("walks", "meta", "technical"),
      inCategories("walks"),
    ]);

    expect(several!.subjects).toEqual([
      {
        name: "Technical",
        slug: "technical",
        address: "/writing/subjects/technical/",
      },
      { name: "Meta", slug: "meta", address: "/writing/subjects/meta/" },
    ]);
    expect(none!.subjects).toEqual([]);
  });

  it("gives each Post its Tags, in the order given", () => {
    const [tagged, untagged] = writingOf([
      withTags("a", "Locks", "Boats"),
      withTags("b"),
    ]);

    expect(tagged!.tags).toEqual([
      { name: "Locks", slug: "locks", address: "/tags/locks/" },
      { name: "Boats", slug: "boats", address: "/tags/boats/" },
    ]);
    expect(untagged!.tags).toEqual([]);
  });

  it("encodes a Tag's special characters in its address", () => {
    expect(writingOf([withTags("a", "★")])[0]!.tags).toEqual([
      { name: "★", slug: "★", address: "/tags/%E2%98%85/" },
    ]);
  });

  const summaryOf = (content: string) => {
    const [article] = writingOf([post({ content })]);
    return article!.kind === "article" ? article!.summary : undefined;
  };
  const sentence = (length: number) => `X${"x".repeat(length - 2)}.`;

  it("sums an Article up in as many whole sentences as fit in 170 characters", () => {
    const first = `See example.com, ${sentence(63)}`;
    expect(first).toHaveLength(80);

    expect(summaryOf(`<p>${first} ${sentence(89)}</p>\n<p>And more.</p>`)).toBe(
      `${first} ${sentence(89)}`,
    );
    expect(summaryOf(`<p>${first} ${sentence(90)}</p>`)).toBe(first);
    expect(summaryOf(`<p>${first} ${sentence(200)} Then short.</p>`)).toBe(
      first,
    );
  });

  it("leaves headings and styles out of an Article's summary", () => {
    expect(
      summaryOf(
        "<h2>The plan</h2>\n<style>p { color: red }</style><h3>Part 1</h3><h4>A</h4><p>We walked for an hour along the canal.  It rained.</p>",
      ),
    ).toBe("We walked for an hour along the canal. It rained.");
  });

  it.each([
    ["", ""],
    [" with spaces around it", " "],
  ])(
    "leaves an update notice%s at the top out of an Article's summary",
    (_, space) => {
      const rest = "We walked for an hour along the canal. It rained.";

      expect(
        summaryOf(
          `<p>${space}<em>Update &#8211; 1/2/2021: I've since <a href="https://example.com/">moved away</a>.</em>${space}</p>\n<h2>The plan</h2>\n<p>${rest}</p>`,
        ),
      ).toBe(rest);
    },
  );

  it.each([
    ["in roman type", "<p>Update: we moved.</p>", "Update: we moved."],
    [
      "that goes on in roman type",
      "<p><em>Update:</em> we moved.</p>",
      "Update: we moved.",
    ],
    [
      "in bold",
      "<p><strong>Update: we moved.</strong></p>",
      "Update: we moved.",
    ],
    [
      "in italics that only mentions an update",
      "<p><em>An Update on sheds.</em></p>",
      "An Update on sheds.",
    ],
    [
      "in italics about something else",
      "<p><em>Updates to follow.</em></p>",
      "Updates to follow.",
    ],
  ])("keeps an opening %s in an Article's summary", (_, opening, text) => {
    const rest = "We walked for an hour along the canal.";

    expect(summaryOf(`${opening}\n<p>${rest}</p>`)).toBe(`${text} ${rest}`);
  });

  it("keeps an update further down in an Article's summary", () => {
    expect(
      summaryOf(
        "<p>We walked for an hour.</p>\n<p><em>Update: it rained all day.</em></p>",
      ),
    ).toBe("We walked for an hour. Update: it rained all day.");
  });

  it("sums an Article up in its first 26 words when whole sentences give 40 characters or fewer", () => {
    const words = (count: number) =>
      Array.from({ length: count }, (_, i) => `Word${i + 1}`).join(" ");
    const long = `${words(60)}.`;

    expect(summaryOf(`<p>${sentence(40)} ${long}</p>`)).toBe(
      `${sentence(40)} ${words(25)}…`,
    );
    expect(summaryOf(`<p>${sentence(41)} ${long}</p>`)).toBe(sentence(41));
  });

  it("sums a short Article up in all of it", () => {
    expect(summaryOf("<p>Short and sweet</p>")).toBe("Short and sweet");
  });
});

describe("yearsOf", () => {
  it("groups Posts by the year they're from, in the order given", () => {
    const writing = writingOf([
      post({ slug: "c", date: "2016-01-01T00:00:00" }),
      post({ slug: "b", date: "2015-12-31T23:59:59" }),
      post({ slug: "a", date: "2015-01-01T00:00:00" }),
    ]);

    expect(yearsOf(writing)).toEqual([
      { year: "2016", posts: [writing[0]] },
      { year: "2015", posts: [writing[1], writing[2]] },
    ]);
  });
});

describe("subjects", () => {
  it("are Technical, Personal, Projects and Meta", () => {
    expect(subjects.map(({ name }) => name)).toEqual([
      "Technical",
      "Personal",
      "Projects",
      "Meta",
    ]);
  });
});

describe("postsIn", () => {
  it("gives a Subject's Posts and no others, in the order given", () => {
    const writing = writingOf([
      inCategories("personal", "technical"),
      inCategories("personal"),
      inCategories("technical"),
      inCategories(),
    ]);
    const technical = subjects.find(({ slug }) => slug === "technical")!;

    expect(postsIn(technical, writing)).toEqual([writing[0], writing[2]]);
  });
});

describe("tagsIn", () => {
  it("gives each Tag in use once, with all its Posts in the order given", () => {
    const writing = writingOf([
      withTags("c", "Boats", "Locks"),
      withTags("b"),
      withTags("a", "Boats"),
    ]);

    expect(tagsIn(writing)).toEqual([
      {
        name: "Boats",
        slug: "boats",
        address: "/tags/boats/",
        posts: [writing[0], writing[2]],
      },
      {
        name: "Locks",
        slug: "locks",
        address: "/tags/locks/",
        posts: [writing[0]],
      },
    ]);
  });

  it("puts Tags in alphabetical order, ignoring case", () => {
    const writing = writingOf([
      withTags("a", "walks", "Boats", "Zips", "apps"),
    ]);

    expect(tagsIn(writing).map(({ name }) => name)).toEqual([
      "apps",
      "Boats",
      "walks",
      "Zips",
    ]);
  });

  it("keeps a Tag apart from a Subject of the same name", () => {
    const writing = writingOf([withTags("b", "Meta"), inCategories("meta")]);
    const meta = subjects.find(({ slug }) => slug === "meta")!;

    expect(tagsIn(writing)[0]!.posts).toEqual([writing[0]]);
    expect(postsIn(meta, writing)).toEqual([writing[1]]);
  });
});

describe("featuredIn", () => {
  const named = (slug: string, changes: Partial<WPPost> = {}) =>
    post({ slug, ...changes });
  const sticky = (slug: string, changes: Partial<WPPost> = {}) =>
    named(slug, { isSticky: true, ...changes });
  const asLink = { postFormats: { nodes: [{ slug: "post-format-link" }] } };
  const asNote = { postFormats: { nodes: [{ slug: "post-format-aside" }] } };
  const featured = (...posts: WPPost[]) =>
    featuredIn(writingOf(posts)).map(({ slug }) => slug);

  it("gives the three newest Articles when no Post is sticky", () => {
    expect(
      featured(
        named("note", asNote),
        named("first"),
        named("second"),
        named("link", {
          ...asLink,
          content: '<p><a href="https://example.com">Sheds</a></p>',
        }),
        named("third"),
        named("fourth"),
      ),
    ).toEqual(["first", "second", "third"]);
  });

  it("gives only the sticky Posts, of any kind", () => {
    expect(
      featured(
        named("newest"),
        sticky("sticky-note", { ...asNote, title: null }),
        named("newer"),
        sticky("sticky-article"),
      ),
    ).toEqual(["sticky-note", "sticky-article"]);
  });

  it("gives the three newest of more sticky Posts", () => {
    expect(
      featured(sticky("a"), sticky("b"), sticky("c"), sticky("d")),
    ).toEqual(["a", "b", "c"]);
  });
});
