import type { LifelogItem } from "@tdee/types/src/bdt";

export const latestOfEach = (lifelog: LifelogItem[]): LifelogItem[] =>
  lifelog.filter(
    (item, i) => lifelog.findIndex(({ kind }) => kind === item.kind) === i,
  );
