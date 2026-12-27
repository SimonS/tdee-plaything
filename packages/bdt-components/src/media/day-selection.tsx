import { type JSX, type ReactNode, useEffect, useRef } from "react";
import { formatDateRange } from "../dates/format-date";
import type { ReadableAtom } from "nanostores";
import { useStore } from "@nanostores/react";
import type { DayEntries } from "../stores/day-entries";
import { heading } from "./day-selection.module.css";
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
  const selection = useStore(props.store);
  const { selected, until } = selection;
  const seen = useRef(selection);
  const view = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selection === seen.current || selection.status === "loading") return;
    seen.current = selection;
    const element = view.current!;
    const { top, bottom } = element.getBoundingClientRect();
    if (top > window.innerHeight / 2 && bottom > window.innerHeight)
      element.scrollIntoView();
  }, [selection]);

  if (!selected) return <p>{props.prompt}</p>;

  return (
    <div ref={view} className="stack">
      <h2 className={heading}>
        {formatDateRange(selected, until ?? selected)}
      </h2>
      <EntriesForDay {...props} />
    </div>
  );
}
