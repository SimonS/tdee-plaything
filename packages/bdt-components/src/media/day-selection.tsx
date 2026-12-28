import { type JSX, type ReactNode, useEffect, useRef } from "react";
import type { DayEntries } from "../stores/day-entries";
import { formatDateRange } from "../dates/format-date";
import { heading } from "./day-selection.module.css";
import { grid } from "./media-entry.module.css";

export type EntryDisplay<T> = {
  empty: string;
  failed: string;
  renderEntry: (entry: T, index: number) => ReactNode;
};

type DaySelectionProps<T> = { selection: DayEntries<T> } & EntryDisplay<T>;

function messageFor<T>({
  selection: { status, entries },
  empty,
  failed,
}: DaySelectionProps<T>): string | undefined {
  if (status === "loading") return "Loading…";
  if (status === "error") return failed;
  return entries.length ? undefined : empty;
}

export function DaySelection<T>(props: DaySelectionProps<T>): JSX.Element {
  const { selection, renderEntry } = props;
  const { chosen, entries } = selection;
  const dateHeading = useRef<HTMLHeadingElement>(null);
  const message = messageFor(props);

  useEffect(() => {
    if (selection.status !== "loading") return;
    const { top, bottom } = dateHeading.current!.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight)
      dateHeading.current!.scrollIntoView();
  }, [selection]);

  return (
    <div className="stack">
      <div className="stack" aria-live="polite">
        {chosen && (
          <h2 ref={dateHeading} className={heading}>
            {formatDateRange(chosen)}
          </h2>
        )}
        {message && <p>{message}</p>}
      </div>
      <div className={grid}>{entries.map(renderEntry)}</div>
    </div>
  );
}
