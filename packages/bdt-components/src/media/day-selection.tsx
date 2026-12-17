import type { JSX, ReactNode } from "react";
import { formatDate } from "../dates/format-date";
import type { ReadableAtom } from "nanostores";
import { useStore } from "@nanostores/react";
import type { DayEntries } from "../stores/day-entries";
import { grid } from "./media-entry.module.css";

interface DaySelectionProps<T> {
  store: ReadableAtom<DayEntries<T>>;
  prompt: string;
  empty: string;
  failed: string;
  renderEntry: (entry: T, index: number) => ReactNode;
}

function EntriesForDay<T>({
  store,
  empty,
  failed,
  renderEntry,
}: DaySelectionProps<T>): JSX.Element {
  const { status, entries } = useStore(store);

  if (status === "loading") return <p>Loading…</p>;
  if (status === "error") return <p>{failed}</p>;
  if (!entries.length) return <p>{empty}</p>;

  return <div className={grid}>{entries.map(renderEntry)}</div>;
}

export function DaySelection<T>(props: DaySelectionProps<T>): JSX.Element {
  const { selected } = useStore(props.store);

  if (selected === undefined) return <p>{props.prompt}</p>;

  return (
    <div className="stack selected-media">
      <h2>{formatDate(selected)}</h2>
      <EntriesForDay {...props} />
    </div>
  );
}
