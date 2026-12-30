import type { JSX } from "react";
import type {
  Article,
  Link,
  Note,
  Post,
} from "@tdee/data-wranglers/src/writing";
import { titleLink } from "../interactions/title-link.module.css";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { credits } from "../typography/credits.module.css";
import { display } from "../typography/display.module.css";
import { prose } from "../typography/prose.module.css";
import { AwayTitle } from "./away-title";
import * as styles from "./listed-post.module.css";

const Words = ({ children }: { children: string }) => (
  <div className={prose}>
    <p>{children}</p>
  </div>
);

const ListedArticle = ({ post }: { post: Article }) => (
  <>
    <h3
      // Stryker disable next-line StringLiteral: visual only
      className={`${display} ${styles.articleTitle}`}
    >
      <a className={titleLink} href={post.address}>
        <span className={underlineOnHover}>{post.name}</span>
      </a>
    </h3>
    <Words>{post.summary}</Words>
  </>
);

const ListedLink = ({ post }: { post: Link }) => (
  <>
    <h3 className={styles.linkTitle}>
      <AwayTitle address={post.away.address}>{post.name}</AwayTitle>
    </h3>
    <p
      // Stryker disable next-line StringLiteral: visual only
      className={`${credits} ${styles.domain}`}
    >
      {post.away.domain}
    </p>
    {post.remark && <Words>{post.remark}</Words>}
  </>
);

const ListedNote = ({ post }: { post: Note }) => <Words>{post.text}</Words>;

const Listed = ({ post }: { post: Post }) => {
  switch (post.kind) {
    case "article":
      return <ListedArticle post={post} />;
    case "link":
      return <ListedLink post={post} />;
    case "note":
      return <ListedNote post={post} />;
  }
};

export const ListedPost = ({ post }: { post: Post }): JSX.Element => (
  <div className={styles.post}>
    <Listed post={post} />
  </div>
);
