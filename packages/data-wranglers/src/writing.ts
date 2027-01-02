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

export interface NamedLink {
  name: string;
  address: string;
}

interface Topic extends NamedLink {
  slug: string;
}

export type Subject = Topic;
export type Tag = Topic;

interface AnyPost extends NamedLink {
  title: string | null;
  slug: string;
  date: string;
  html: string;
  subjects: Subject[];
  tags: Tag[];
  isSticky: boolean;
  newer?: NamedLink;
  older?: NamedLink;
}

export type Article = AnyPost & { kind: "article"; summary: string };
export type Link = AnyPost & { kind: "link"; away: Away; remark: string };
export type Note = AnyPost & { kind: "note"; text: string };
export type Post = Article | Link | Note;

export interface TagInUse extends Tag {
  posts: Post[];
}

const WORDS_IN_NAME = 7;
const MOST_FEATURED = 3;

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

export const subjects: Subject[] = [
  "Technical",
  "Personal",
  "Projects",
  "Meta",
].map((name) => {
  const slug = name.toLowerCase();
  return { name, slug, address: `/writing/subjects/${slug}/` };
});

const subjectsOf = ({ categories }: WPPost): Subject[] => {
  const slugs = categories.nodes.map(({ slug }) => slug);
  return subjects.filter(({ slug }) => slugs.includes(slug));
};

const tagsOf = ({ tags }: WPPost): Tag[] =>
  tags.nodes.map(({ name, slug }) => ({
    name,
    slug,
    address: `/tags/${encodeURIComponent(slug)}/`,
  }));

const LINK = "post-format-link";
const NOTES = ["post-format-aside", "post-format-status"];

const postOf = (post: WPPost, addresses: Map<string, string>): Post => {
  const { title, slug, date, content, postFormats, isSticky } = post;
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
    subjects: subjectsOf(post),
    tags: tagsOf(post),
    isSticky,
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

  const titled = postTitled(title);
  return isLink || formats.some((format) => NOTES.includes(format))
    ? { ...titled, kind: "note", text: text || titled.name }
    : { ...titled, kind: "article", summary: summaryOf(html) };
};

const writingOf = (posts: WPPost[]): Post[] => {
  const addresses = new Map(
    posts.map(({ slug }) => [wordPressSlug(slug), addressOf(slug)]),
  );

  return posts
    .map((post) => postOf(post, addresses))
    .map((post, i, all) => ({ ...post, newer: all[i - 1], older: all[i + 1] }));
};

export const postsIn = (topic: Topic, writing: Post[]): Post[] =>
  writing.filter((post) =>
    [...post.subjects, ...post.tags].some(
      ({ address }) => address === topic.address,
    ),
  );

export const tagsIn = (writing: Post[]): TagInUse[] => {
  const tags = new Map(
    writing.flatMap((post) => post.tags).map((tag) => [tag.slug, tag]),
  );
  return [...tags.values()]
    .map((tag) => ({ ...tag, posts: postsIn(tag, writing) }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
};

export const featuredIn = (writing: Post[]): Post[] => {
  const sticky = writing.filter(({ isSticky }) => isSticky);
  const articles = writing.filter(({ kind }) => kind === "article");
  return (sticky.length > 0 ? sticky : articles).slice(0, MOST_FEATURED);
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
