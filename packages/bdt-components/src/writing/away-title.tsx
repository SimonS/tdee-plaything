import type { JSX } from "react";
import { TitleLink } from "../interactions/title-link";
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
    <TitleLink address={address}>
      {words.map((word) => `${word} `)}
      <span className={styles.together}>
        {last}
        <svg className={styles.arrow} viewBox="0 0 18 18" aria-hidden="true">
          <path d="M4 14L14 4M6 4H14V12" />
        </svg>
        <span className={visuallyHidden}> (on another site)</span>
      </span>
    </TitleLink>
  );
};
