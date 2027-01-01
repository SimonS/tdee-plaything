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

interface ListedProps<P extends Post> {
  post: P;
  titleAs: "h2" | "h3";
}

const ListedArticle = ({ post, titleAs: Title }: ListedProps<Article>) => (
  <>
    <Title
      // Stryker disable next-line StringLiteral: visual only
      className={`${display} ${styles.articleTitle}`}
    >
      <a className={titleLink} href={post.address}>
        <span className={underlineOnHover}>{post.name}</span>
      </a>
    </Title>
    <Words>{post.summary}</Words>
  </>
);

const ListedLink = ({ post, titleAs: Title }: ListedProps<Link>) => (
  <>
    <Title className={styles.linkTitle}>
      <AwayTitle address={post.away.address}>{post.name}</AwayTitle>
    </Title>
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

const Listed = ({ post, titleAs }: ListedProps<Post>) => {
  switch (post.kind) {
    case "article":
      return <ListedArticle post={post} titleAs={titleAs} />;
    case "link":
      return <ListedLink post={post} titleAs={titleAs} />;
    case "note":
      return <ListedNote post={post} />;
  }
};

export const ListedPost = (props: ListedProps<Post>): JSX.Element => (
  <div className={styles.post}>
    <Listed {...props} />
  </div>
);
