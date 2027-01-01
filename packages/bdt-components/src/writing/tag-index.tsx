import type { JSX } from "react";
import type { TagInUse } from "@tdee/data-wranglers/src/writing";
import { titleLink } from "../interactions/title-link.module.css";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { display } from "../typography/display.module.css";
import { visuallyHidden } from "../typography/visually-hidden.module.css";
import * as styles from "./tag-index.module.css";

const sizeFor = (count: number): string => {
  if (count >= 8) return styles.onEightOrMore;
  if (count >= 5) return styles.onFiveToSeven;
  if (count >= 3) return styles.onThreeOrFour;
  if (count === 2) return styles.onTwo;
  return styles.onOne;
};

const IndexedTag = ({ tag }: { tag: TagInUse }) => {
  const count = tag.posts.length;
  return (
    <li className={`${display} ${sizeFor(count)}`}>
      <a className={titleLink} href={tag.address}>
        <span className={underlineOnHover}>{tag.name}</span>
      </a>
      {count > 1 && (
        <sup className={styles.count}>
          <span className={visuallyHidden}> </span>
          {count}
          <span className={visuallyHidden}> posts</span>
        </sup>
      )}
    </li>
  );
};

export const TagIndex = ({ tags }: { tags: TagInUse[] }): JSX.Element => (
  <ul className={styles.index}>
    {tags.map((tag) => (
      <IndexedTag key={tag.slug} tag={tag} />
    ))}
  </ul>
);
