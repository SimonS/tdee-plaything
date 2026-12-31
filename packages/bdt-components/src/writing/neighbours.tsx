import type { JSX, ReactNode } from "react";
import type { Post, NamedLink } from "@tdee/data-wranglers/src/writing";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { credits } from "../typography/credits.module.css";
import * as styles from "./neighbours.module.css";

interface NeighbourProps {
  post: NamedLink;
  className: string;
  children: ReactNode;
}

const Neighbour = ({ post, className, children }: NeighbourProps) => (
  <a className={className} href={post.address}>
    <span className={credits}>{children}</span>
    <span
      // Stryker disable next-line StringLiteral: visual only
      className={`${styles.name} ${underlineOnHover}`}
    >
      {post.name}
    </span>
  </a>
);

export const Neighbours = ({
  older,
  newer,
}: Pick<Post, "older" | "newer">): JSX.Element => (
  <nav className={styles.neighbours} aria-label="Older and newer">
    {older && (
      <Neighbour post={older} className={styles.neighbour}>
        <span aria-hidden="true">← </span>Older
      </Neighbour>
    )}
    {newer && (
      <Neighbour post={newer} className={`${styles.neighbour} ${styles.newer}`}>
        Newer<span aria-hidden="true"> →</span>
      </Neighbour>
    )}
  </nav>
);
