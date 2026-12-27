import { display } from "../typography/display.module.css";
import type { Place } from "./tile";
import * as styles from "./title-style.module.css";

const LONG_TITLE = 25;

const sizeFor = (title: string, place: Place): string => {
  if (place !== "lead") return styles.title;
  return title.length < LONG_TITLE ? styles.leadTitle : styles.longLeadTitle;
};

export const titleStyleFor = (title: string, place: Place): string =>
  `${display} ${sizeFor(title, place)}`;
