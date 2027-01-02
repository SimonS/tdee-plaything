import type { Article, Link, Note } from "@tdee/data-wranglers/src/writing";

export const article: Article = {
  kind: "article",
  title: "A walk by the canal",
  name: "A walk by the canal",
  slug: "a-walk-by-the-canal",
  address: "/writing/a-walk-by-the-canal/",
  date: "2016-02-15T10:00:00",
  html: "<p>We walked for an hour. Then home.</p>",
  subjects: [],
  tags: [],
  isSticky: false,
  summary: "We walked for an hour.",
};

export const link: Link = {
  kind: "link",
  title: "How to tidy sheds",
  name: "How to tidy sheds",
  slug: "tidy-sheds",
  address: "/writing/tidy-sheds/",
  date: "2016-01-03T10:00:00",
  html: "<p>So tidy.</p>",
  subjects: [],
  tags: [],
  isSticky: false,
  away: {
    address: "https://sheds.example.com/tidy/",
    domain: "sheds.example.com",
  },
  remark: "So tidy.",
};

export const note: Note = {
  kind: "note",
  title: "Milk",
  name: "Milk",
  slug: "milk",
  address: "/writing/milk/",
  date: "2015-12-31T10:00:00",
  html: "<p>We’re out of milk.</p>",
  subjects: [],
  tags: [],
  isSticky: false,
  text: "We’re out of milk.",
};
