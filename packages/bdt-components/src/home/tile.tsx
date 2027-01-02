import type { CSSProperties, JSX, ReactNode } from "react";
import { sectionHref, type Section } from "../nav/nav";
import type { Spot } from "../tokens/tokens";
import { LinkedBlock } from "./linked-block";
import * as styles from "./tile.module.css";

export type Place = "lead" | "halfOnPhone" | "wideOnPhone";

export interface PlacedLog {
  day: string;
  place: Place;
}

interface TileProps extends PlacedLog {
  section: Section & Spot;
  type: string;
  title: ReactNode;
  titleStyle: string;
  detail?: string;
  picture: ReactNode;
  shape: number;
}

export const Tile = ({
  section,
  day,
  place,
  type,
  title,
  titleStyle,
  detail,
  picture,
  shape,
}: TileProps): JSX.Element => (
  <LinkedBlock
    spot={section}
    href={sectionHref(section)}
    type={type}
    date={day}
    title={title}
    titleStyle={titleStyle}
    detail={detail}
    className={`${styles.tile} ${styles[place]}`}
    textClassName={styles.text}
    style={{ "--shape": shape } as CSSProperties}
  >
    <div className={styles.frame}>{picture}</div>
  </LinkedBlock>
);
