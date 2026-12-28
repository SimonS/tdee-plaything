import { type JSX, useState } from "react";
import { useStore } from "@nanostores/react";
import type { Day, DayCount, IsoDate } from "@tdee/types/src/bdt";
import { DaySelection, type EntryDisplay } from "../media/day-selection";
import { createDayStore } from "../stores/day-entries";
import Heatmap, { type HeatmapSubject } from "../visualisations/heatmap";

export type DayBrowserData<T> = {
  latest?: Day<T>;
  aggregated: DayCount[];
  currentYear: number;
};

type DayBrowserProps<T> = DayBrowserData<T> & {
  urlFor: (day: IsoDate) => string;
  display: EntryDisplay<T>;
  heatmap: HeatmapSubject;
};

export function DayBrowser<T>({
  latest,
  aggregated,
  currentYear,
  urlFor,
  display,
  heatmap,
}: DayBrowserProps<T>): JSX.Element {
  const [store] = useState(() => createDayStore(urlFor, latest));
  const selection = useStore(store);

  return (
    <>
      <DaySelection selection={selection} {...display} />
      <Heatmap
        data={aggregated}
        currentYear={currentYear}
        chosen={selection.chosen}
        onSelect={store.select}
        onSelectWeek={store.selectWeek}
        {...heatmap}
      />
    </>
  );
}
