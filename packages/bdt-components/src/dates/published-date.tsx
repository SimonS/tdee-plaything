import type { JSX } from "react";
import { formatDate } from "./format-date";

export const PublishedDate = ({ date }: { date: string }): JSX.Element => (
  <time className="dt-published" dateTime={date}>
    {formatDate(date)}
  </time>
);
