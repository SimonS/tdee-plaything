import { load } from "cheerio";
import type { WPPost } from "@tdee/types/src/bdt";

export interface PostLink {
  name: string;
  address: string;
}

export interface Post extends PostLink {
  title: string | null;
  slug: string;
  date: string;
  html: string;
  newer?: PostLink;
  older?: PostLink;
}

const NAME_LENGTH = 7;

export const addressOf = (slug: string): string =>
  `/writing/${encodeURIComponent(slug)}/`;

const firstWords = (text: string): string => {
  const words = text.trim().split(/\s+/);
  const start = words.slice(0, NAME_LENGTH).join(" ");
  return words.length > NAME_LENGTH ? `${start}…` : start;
};

const textOf = (html: string): string => load(html).text();

const wordPressAddress =
  /^https?:\/\/breakfastdinnertea\.co\.uk\/\d{4}\/\d{2}\/([^/?#]+)\/?/;

const withLinksBetween = (posts: WPPost[], html: string): string => {
  const slugs = new Set(posts.map(({ slug }) => slug));
  const $ = load(html, null, false);
  $("a[href]").attr("href", (_, href) =>
    href.replace(wordPressAddress, (original, encodedSlug: string) => {
      const slug = decodeURIComponent(encodedSlug);
      return slugs.has(slug) ? addressOf(slug) : original;
    }),
  );
  return $.html();
};

const ready = (
  { title, slug, date, content }: WPPost,
  _: number,
  posts: WPPost[],
): Post => {
  const html = withLinksBetween(posts, content ?? "");
  return {
    title,
    name: title ?? firstWords(textOf(html)),
    slug,
    address: addressOf(slug),
    date,
    html,
  };
};

const writingOf = (posts: WPPost[]): Post[] =>
  posts
    .map(ready)
    .map((post, i, all) => ({ ...post, newer: all[i - 1], older: all[i + 1] }));

export default writingOf;
