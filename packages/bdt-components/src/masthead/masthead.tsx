import type { CSSProperties, JSX, ReactNode } from "react";
import { onSpotColour, spotColour, type Spot } from "../tokens/tokens";
import * as styles from "./masthead.module.css";

type MastheadProps = {
  title: ReactNode;
  spot?: Spot;
  lede?: ReactNode;
  figure?: ReactNode;
};

const spotColours = (spot: Spot) =>
  ({
    "--masthead-spot": spotColour(spot),
    "--masthead-on": onSpotColour(spot),
  }) as CSSProperties;

export const Masthead = ({
  title,
  spot,
  lede,
  figure,
}: MastheadProps): JSX.Element => (
  <header
    className={
      // Stryker disable next-line StringLiteral: visual only
      spot ? `${styles.masthead} ${styles.spotBlock}` : styles.masthead
    }
    style={spot ? spotColours(spot) : undefined}
  >
    <h1 className={styles.title}>{title}</h1>
    {(lede || figure) && (
      <div className={styles.aside}>
        {
          // Stryker disable next-line LogicalOperator: visual only
          lede && <div className={styles.lede}>{lede}</div>
        }
        {
          // Stryker disable next-line LogicalOperator: visual only
          figure && <div className={styles.figure}>{figure}</div>
        }
      </div>
    )}
  </header>
);

export default Masthead;
