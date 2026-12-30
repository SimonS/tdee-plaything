import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import { addressOf } from "@tdee/data-wranglers/src/writing";
import type { WPPost, WPTaxonomyTerm } from "@tdee/types/src/bdt";

interface PostEntryProps {
  post: WPPost;
}

export const PostEntry = ({ post }: PostEntryProps): JSX.Element => {
  return (
    <article className="stack compressed">
      <header>
        <h2>
          <a href={addressOf(post.slug)}>{post.title}</a>
        </h2>
        <Credits items={[dateCredit(post.date)]} />
      </header>
      <div dangerouslySetInnerHTML={{ __html: post.excerpt }} />
      {post.categories.nodes.length > 0 && (
        <ul className="categories">
          {post.categories.nodes.map((cat: WPTaxonomyTerm) => (
            <li key={cat.slug}>
              <a href={`/blog/category/${cat.slug}/`}>{cat.name}</a>
            </li>
          ))}
        </ul>
      )}
      {post.tags.nodes.length > 0 && (
        <ul className="tags">
          {post.tags.nodes.map((tag: WPTaxonomyTerm) => (
            <li key={tag.slug}>
              <a href={`/blog/tag/${tag.slug}/`}>{tag.name}</a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
};
