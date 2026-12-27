import type { JSX, ReactNode } from "react";
import { SpotBlock } from "../spot-block/spot-block";
import type { Spot } from "../tokens/tokens";
import { display } from "../typography/display.module.css";
import * as styles from "./masthead.module.css";

type MastheadProps = {
  title: ReactNode;
  spot?: Spot;
  lede?: ReactNode;
  figure?: ReactNode;
};

export const Masthead = ({
  title,
  spot,
  lede,
  figure,
}: MastheadProps): JSX.Element => {
  const contents = (
    <>
      <h1
        // Stryker disable next-line StringLiteral: visual only
        className={`${display} ${styles.title}`}
      >
        {title}
      </h1>
      {(lede || figure) && (
        <div className={styles.aside}>
          {lede && <div className={styles.lede}>{lede}</div>}
          {figure && <div className={styles.figure}>{figure}</div>}
        </div>
      )}
    </>
  );
  return spot ? (
    <SpotBlock
      as="header"
      spot={spot}
      // Stryker disable next-line StringLiteral: visual only
      className={`${styles.masthead} ${styles.padded}`}
    >
      {contents}
    </SpotBlock>
  ) : (
    <header className={styles.masthead}>{contents}</header>
  );
};

export default Masthead;
