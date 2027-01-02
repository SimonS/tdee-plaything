import { display } from "../typography/display.module.css";
import type { Place } from "./tile";
import * as styles from "./title-style.module.css";

const LONG_TITLE = 25;

export const titleStyle = `${display} ${styles.title}`;

export const titleStyleFor = (title: string, place: Place): string => {
  if (place !== "lead") return titleStyle;
  return `${display} ${title.length < LONG_TITLE ? styles.leadTitle : styles.longLeadTitle}`;
};
