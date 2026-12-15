import type { JSX } from "react";
import { formatDate } from "./format-date";

export const PublishedDate = ({ date }: { date: string }): JSX.Element => (
  <time className="dt-published" dateTime={date}>
    {formatDate(date)}
  </time>
);

export const dateCredit = (date: string): JSX.Element | undefined =>
  Number.isNaN(new Date(date).getTime()) ? undefined : (
    <PublishedDate key="date" date={date} />
  );
