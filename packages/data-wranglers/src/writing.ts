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

const WORDS_IN_NAME = 7;

export const addressOf = (slug: string): string =>
  `/writing/${encodeURIComponent(slug)}/`;

const firstWords = (text: string): string => {
  const words = text.trim().split(/\s+/);
  const start = words.slice(0, WORDS_IN_NAME).join(" ");
  return words.length > WORDS_IN_NAME ? `${start}…` : start;
};

const textOf = (html: string): string => load(html).text();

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

const writingOf = (posts: WPPost[]): Post[] => {
  const addresses = new Map(
    posts.map(({ slug }) => [wordPressSlug(slug), addressOf(slug)]),
  );

  return posts
    .map(({ title, slug, date, content }) => {
      const html = withPlaygroundLinks(content ?? "", addresses);
      return {
        title,
        name: title ?? firstWords(textOf(html)),
        slug,
        address: addressOf(slug),
        date,
        html,
      };
    })
    .map((post, i, all) => ({ ...post, newer: all[i - 1], older: all[i + 1] }));
};

export default writingOf;
