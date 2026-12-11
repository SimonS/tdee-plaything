import type { JSX, ReactNode } from "react";
import type { ReadableAtom } from "nanostores";
import { useStore } from "@nanostores/react";
import type { DayEntries } from "../stores/day-entries";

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

  return <>{entries.map(renderEntry)}</>;
}

export function DaySelection<T>(props: DaySelectionProps<T>): JSX.Element {
  const { selected } = useStore(props.store);

  if (selected === undefined) return <p>{props.prompt}</p>;

  return (
    <div className="stack selected-media">
      <h2>Date: {new Date(selected).toDateString()}</h2>
      <EntriesForDay {...props} />
    </div>
  );
}
