import type { CSSProperties, JSX, ReactNode } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import { sectionHref, type Section } from "../nav/nav";
import { SpotBlock } from "../spot-block/spot-block";
import type { Spot } from "../tokens/tokens";
import * as styles from "./tile.module.css";

export type Place = "lead" | "wide" | "half";

export interface PlacedLog {
  day: string;
  place: Place;
}

interface TileProps extends PlacedLog {
  section: Section & Spot;
  type: string;
  title: ReactNode;
  detail?: string;
  picture: ReactNode;
  shape: number;
  phoneShape?: number;
}

export const Tile = ({
  section,
  day,
  place,
  type,
  title,
  detail,
  picture,
  shape,
  phoneShape = shape,
}: TileProps): JSX.Element => (
  <SpotBlock
    as="a"
    spot={section}
    href={sectionHref(section)}
    className={`${styles.tile} ${styles[place]}`}
    style={{ "--shape": shape, "--phone-shape": phoneShape } as CSSProperties}
  >
    <div className={styles.frame}>{picture}</div>
    <div className={styles.text}>
      <Credits items={[type, dateCredit(day)]} />
      {title}
      {detail && <Credits items={[detail]} />}
    </div>
  </SpotBlock>
);
