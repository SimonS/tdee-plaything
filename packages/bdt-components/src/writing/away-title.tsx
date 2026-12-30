import type { JSX } from "react";
import { titleLink } from "../interactions/title-link.module.css";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { visuallyHidden } from "../typography/visually-hidden.module.css";
import * as styles from "./away-title.module.css";

interface AwayTitleProps {
  address: string;
  children: string;
}

export const AwayTitle = ({
  address,
  children,
}: AwayTitleProps): JSX.Element => {
  const words = children.split(" ");
  const last = words.pop();
  return (
    <a className={titleLink} href={address}>
      <span className={underlineOnHover}>
        {words.map((word) => `${word} `)}
        <span className={styles.together}>
          {last}
          <svg className={styles.arrow} viewBox="0 0 18 18" aria-hidden="true">
            <path d="M4 14L14 4M6 4H14V12" />
          </svg>
          <span className={visuallyHidden}> (on another site)</span>
        </span>
      </span>
    </a>
  );
};
