import type { LifelogItem } from "@tdee/types/src/bdt";
import { isActivity, isFilm, isPodcast, isWeighin } from "./entry-kinds";

const kinds = [isFilm, isPodcast, isActivity, isWeighin];

export const latestOfEach = (lifelog: LifelogItem[]): LifelogItem[] => {
  const latest = new Set(
    kinds.map((isKind) => lifelog.find(({ entry }) => isKind(entry))),
  );
  return lifelog.filter((item) => latest.has(item));
};
