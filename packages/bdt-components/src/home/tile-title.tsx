import type { JSX, ReactNode } from "react";
import { display } from "../typography/display.module.css";
import type { Place } from "./tile";
import * as styles from "./tile-title.module.css";

interface TileTitleProps {
  place: Place;
  text: string;
  suffix?: ReactNode;
}

const LONG_TITLE = 25;

const sizeFor = (text: string, place: Place): string => {
  if (place !== "lead") return styles.title;
  return text.length < LONG_TITLE ? styles.leadTitle : styles.longLeadTitle;
};

export const TileTitle = ({
  place,
  text,
  suffix,
}: TileTitleProps): JSX.Element => (
  <h2 className={`${display} ${sizeFor(text, place)}`}>
    {text}
    {suffix && <> {suffix}</>}
  </h2>
);
