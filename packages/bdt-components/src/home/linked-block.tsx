import type { CSSProperties, JSX, ReactNode } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { SpotBlock } from "../spot-block/spot-block";
import type { Spot } from "../tokens/tokens";
import * as styles from "./linked-block.module.css";

interface LinkedBlockProps {
  spot: Spot;
  href: string;
  type: string;
  date: string;
  title: ReactNode;
  titleStyle: string;
  detail?: string;
  className: string;
  textClassName: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export const LinkedBlock = ({
  spot,
  href,
  type,
  date,
  title,
  titleStyle,
  detail,
  className,
  textClassName,
  style,
  children,
}: LinkedBlockProps): JSX.Element => (
  <SpotBlock
    as="a"
    spot={spot}
    href={href}
    className={`${styles.block} ${className}`}
    style={style}
  >
    {children}
    <div className={`${styles.text} ${textClassName}`}>
      <Credits items={[type, dateCredit(date)]} />
      <h2 className={`${titleStyle} ${underlineOnHover}`}>{title}</h2>
      {detail && <Credits items={[detail]} />}
    </div>
  </SpotBlock>
);
