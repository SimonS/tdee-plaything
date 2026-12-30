import type { JSX } from "react";
import type { Day, LifelogEntry } from "@tdee/types/src/bdt";
import { formatDate } from "../dates/format-date";
import { credits } from "../typography/credits.module.css";
import { display } from "../typography/display.module.css";
import { headline, ruledHeading } from "../typography/ruled-heading.module.css";
import { LifeLogEntry } from "./lifelog-entry";
import { day as daySection, dayName } from "./lifelog-days.module.css";

interface LifelogDaysProps {
  days: Day<LifelogEntry>[];
}

const DayDate = ({ day }: { day: string }): JSX.Element => {
  const [weekday, date, month, year] = formatDate(day).split(" ");
  return (
    <time dateTime={day}>
      <span
        // Stryker disable next-line StringLiteral: visual only
        className={`${display} ${headline} ${dayName}`}
      >
        {weekday} {date}
      </span>{" "}
      <span className={credits}>
        {month} {year}
      </span>
    </time>
  );
};

export const LifelogDays = ({ days }: LifelogDaysProps): JSX.Element => (
  <>
    {days.map(({ day, entries }) => (
      <section key={day} className={daySection} aria-labelledby={`day-${day}`}>
        <h2 id={`day-${day}`} className={ruledHeading}>
          <DayDate day={day} />
        </h2>
        {entries.map((entry, i) => (
          <LifeLogEntry key={i} entry={entry} />
        ))}
      </section>
    ))}
  </>
);
