import type { JSX } from "react";
import type { Year } from "@tdee/data-wranglers/src/writing";
import { display } from "../typography/display.module.css";
import { headline, ruledHeading } from "../typography/ruled-heading.module.css";
import { PostList } from "./post-list";
import * as styles from "./writing-list.module.css";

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
        <PostList posts={posts} underYear />
      </section>
    ))}
  </div>
);
