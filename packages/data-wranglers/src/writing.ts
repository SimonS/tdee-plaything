import { load } from "cheerio";
import type { WPPost } from "@tdee/types/src/bdt";
import { groupInOrder } from "./collections";
import {
  awayIn,
  firstWords,
  remarkOf,
  summaryOf,
  textOf,
  type Away,
} from "./post-html";

export interface PostLink {
  name: string;
  address: string;
}

interface AnyPost extends PostLink {
  title: string | null;
  slug: string;
  date: string;
  html: string;
  newer?: PostLink;
  older?: PostLink;
}

export type Article = AnyPost & { kind: "article"; summary: string };
export type Link = AnyPost & { kind: "link"; away: Away; remark: string };
export type Note = AnyPost & { kind: "note"; text: string };
export type Post = Article | Link | Note;

const WORDS_IN_NAME = 7;

export const addressOf = (slug: string): string =>
  `/writing/${encodeURIComponent(slug)}/`;

const wordPressAddress =
  /^https?:\/\/breakfastdinnertea\.co\.uk\/\d{4}\/\d{2}\/([^/?#]+)\/?/;

const wordPressSlug = (slug: string): string =>
  encodeURIComponent(slug).toLowerCase();

const withPlaygroundLinks = (
  html: string,
  addresses: Map<string, string>,
): string => {
  const $ = load(html, null, false);
  $("a[href]").attr("href", (_, href) =>
    href.replace(
      wordPressAddress,
      (original, slug: string) => addresses.get(slug) ?? original,
    ),
  );
  return $.html();
};

const LINK = "post-format-link";
const NOTES = ["post-format-aside", "post-format-status"];

const postOf = (
  { title, slug, date, content, postFormats }: WPPost,
  addresses: Map<string, string>,
): Post => {
  const html = withPlaygroundLinks(content ?? "", addresses);
  const formats = postFormats.nodes.map((format) => format.slug);
  const isLink = formats.includes(LINK);
  const text = textOf(html);
  const postTitled = (heading: string | null) => ({
    title: heading,
    name: heading ?? firstWords(text, WORDS_IN_NAME),
    slug,
    address: addressOf(slug),
    date,
    html,
  });

  const away = isLink && awayIn(html);
  if (away) {
    const { words, address, domain } = away;
    return {
      ...postTitled(title ?? (words || null)),
      kind: "link",
      away: { address, domain },
      remark: remarkOf(html, address),
    };
  }

  const post = postTitled(title);
  return isLink || formats.some((format) => NOTES.includes(format))
    ? { ...post, kind: "note", text: text || post.name }
    : { ...post, kind: "article", summary: summaryOf(html) };
};

const writingOf = (posts: WPPost[]): Post[] => {
  const addresses = new Map(
    posts.map(({ slug }) => [wordPressSlug(slug), addressOf(slug)]),
  );

  return posts
    .map((post) => postOf(post, addresses))
    .map((post, i, all) => ({ ...post, newer: all[i - 1], older: all[i + 1] }));
};

export interface Year {
  year: string;
  posts: Post[];
}

const yearOf = ({ date }: Post): string => date.slice(0, "yyyy".length);

export const yearsOf = (writing: Post[]): Year[] =>
  groupInOrder(writing, yearOf).map(({ key, items }) => ({
    year: key,
    posts: items,
  }));

export default writingOf;
