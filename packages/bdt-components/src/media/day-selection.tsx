import { type JSX, type ReactNode, useEffect, useRef } from "react";
import { formatDateRange } from "../dates/format-date";
import type { DayEntries } from "../stores/day-entries";
import { heading } from "./day-selection.module.css";
import { grid } from "./media-entry.module.css";

export type DayWording<T> = {
  empty: string;
  failed: string;
  renderEntry: (entry: T, index: number) => ReactNode;
};

type DaySelectionProps<T> = { selection: DayEntries<T> } & DayWording<T>;

export function DaySelection<T>({
  selection,
  empty,
  failed,
  renderEntry,
}: DaySelectionProps<T>): JSX.Element {
  const { chosen, status, entries } = selection;
  const date = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (selection.status !== "loading") return;
    const { top, bottom } = date.current!.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) date.current!.scrollIntoView();
  }, [selection]);

  const messages = {
    loading: "Loading…",
    error: failed,
    loaded: entries.length ? undefined : empty,
  };
  const message = messages[status];

  return (
    <div className="stack">
      <div
        className="stack"
        aria-live="polite"
        aria-busy={status === "loading"}
      >
        {chosen && (
          <h2 ref={date} className={heading}>
            {formatDateRange(chosen.from, chosen.to)}
          </h2>
        )}
        {message && <p>{message}</p>}
      </div>
      {entries.length > 0 && (
        <div className={grid}>{entries.map(renderEntry)}</div>
      )}
    </div>
  );
}
