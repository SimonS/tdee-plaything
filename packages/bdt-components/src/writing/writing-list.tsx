import type { JSX } from "react";
import type { Post, Year } from "@tdee/data-wranglers/src/writing";
import { dayAndMonth } from "../dates/format-date";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { credits } from "../typography/credits.module.css";
import { display } from "../typography/display.module.css";
import { headline, ruledHeading } from "../typography/ruled-heading.module.css";
import { ListedPost } from "./listed-post";
import * as styles from "./writing-list.module.css";

const Row = ({ post }: { post: Post }) => (
  <li className={styles.row}>
    <a
      // Stryker disable next-line StringLiteral: visual only
      className={`${credits} ${styles.date}`}
      href={post.address}
    >
      <time className={underlineOnHover} dateTime={post.date}>
        {dayAndMonth(post.date)}
      </time>
    </a>
    <ListedPost post={post} />
  </li>
);

export const WritingList = ({ years }: { years: Year[] }): JSX.Element => (
  <div className={styles.years}>
    {years.map(({ year, posts }) => (
      <section key={year} aria-labelledby={`year-${year}`}>
        <h2
          id={`year-${year}`}
          // Stryker disable next-line StringLiteral: visual only
          className={`${display} ${headline} ${ruledHeading}`}
        >
          {year}
        </h2>
        <ol className={styles.posts}>
          {posts.map((post) => (
            <Row key={post.slug} post={post} />
          ))}
        </ol>
      </section>
    ))}
  </div>
);
