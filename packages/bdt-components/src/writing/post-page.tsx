import type { JSX } from "react";
import type { Post } from "@tdee/data-wranglers/src/writing";
import { CreditLinks } from "../credits/credit-links";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import { display } from "../typography/display.module.css";
import { prose } from "../typography/prose.module.css";
import { AwayTitle } from "./away-title";
import { Neighbours } from "./neighbours";
import * as styles from "./post-page.module.css";
import { text } from "./post-text.module.css";

const LONG_TITLE = 70;

const Title = ({ post, children }: { post: Post; children: string }) => (
  <h1
    className={`${display} ${children.length < LONG_TITLE ? styles.title : styles.longTitle}`}
  >
    {post.kind === "link" ? (
      <AwayTitle address={post.away.address}>{children}</AwayTitle>
    ) : (
      children
    )}
  </h1>
);

export const PostPage = ({ post }: { post: Post }): JSX.Element => (
  <div className={styles.page}>
    <article className={styles.column}>
      <header className={styles.header}>
        {post.title && <Title post={post}>{post.title}</Title>}
        <Credits
          items={[
            dateCredit(post.date),
            ...post.subjects.map(({ name, address }) => (
              <a key={address} href={address}>
                {name}
              </a>
            )),
          ]}
        />
      </header>
      <div
        // Stryker disable next-line StringLiteral: visual only
        className={`${prose} ${text}`}
        dangerouslySetInnerHTML={{ __html: post.html }}
      />
      {post.tags.length > 0 && (
        <div className={styles.tags}>
          <CreditLinks label="Tags" links={post.tags} />
        </div>
      )}
    </article>
    <Neighbours older={post.older} newer={post.newer} />
  </div>
);
