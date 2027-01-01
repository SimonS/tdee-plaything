import type { JSX } from "react";
import type { Post } from "@tdee/data-wranglers/src/writing";
import { dayAndMonth, dayMonthAndYear } from "../dates/format-date";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { credits } from "../typography/credits.module.css";
import { ListedPost } from "./listed-post";
import * as styles from "./post-list.module.css";

interface PostListProps {
  posts: Post[];
  underYear?: boolean;
}

export const PostList = ({ posts, underYear }: PostListProps): JSX.Element => (
  <ol className={styles.posts}>
    {posts.map((post) => (
      <li key={post.slug} className={styles.row}>
        <a
          // Stryker disable next-line StringLiteral: visual only
          className={`${credits} ${styles.date}`}
          href={post.address}
        >
          <time className={underlineOnHover} dateTime={post.date}>
            {underYear ? dayAndMonth(post.date) : dayMonthAndYear(post.date)}
          </time>
        </a>
        <ListedPost post={post} titleAs={underYear ? "h3" : "h2"} />
      </li>
    ))}
  </ol>
);
