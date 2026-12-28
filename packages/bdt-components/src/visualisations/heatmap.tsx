import {
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
  type ReactNode,
  useState,
} from "react";
import type { DayCount, IsoDate } from "@tdee/types/src/bdt";
import type { DayRange } from "../stores/day-entries";
import { touchTarget } from "../interactions/touch-target.module.css";
import { type Spot, deepSpotColour, spotColour } from "../tokens/tokens";
import { credits } from "../typography/credits.module.css";
import {
  type Step,
  type YearDay,
  daysOfYear,
  isChosen,
  stepFor,
  totalOf,
  weeksOf,
} from "./heatmap-year";
import {
  daily,
  heatmap,
  mark,
  monthRest,
  weekly,
  year as yearClass,
  yearLabel,
} from "./heatmap.module.css";

type Noun = { one: string; many: string };

export type HeatmapStyle = {
  spot: Spot;
  noun: Noun;
  daySteps: Step[];
  weekSteps: Step[];
};

type Section = Omit<HeatmapStyle, "spot"> & {
  chosen?: DayRange;
  onSelect: (day: IsoDate) => void;
  onSelectWeek: (days: DayCount[]) => void;
};

type Mark = {
  name: string;
  count: number;
  chosen: boolean;
  step: Step;
  place: Record<`--${string}`, number>;
  onSelect: () => void;
};

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const weeksInQuarter = 13;

const counted = (count: number, { one, many }: Noun): string =>
  `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;

const Marks = ({
  label,
  className,
  marks,
  sideways,
  children,
}: {
  label: string;
  className: string;
  marks: Mark[];
  sideways: number;
  children?: ReactNode;
}): JSX.Element => {
  const [reached, setReached] = useState(0);

  const move = (event: KeyboardEvent<HTMLElement>) => {
    const destinations: Record<string, number> = {
      ArrowUp: reached - 1,
      ArrowDown: reached + 1,
      ArrowLeft: reached - sideways,
      ArrowRight: reached + sideways,
      Home: 0,
      End: marks.length - 1,
    };
    const destination = destinations[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    event.currentTarget
      .querySelector<HTMLElement>(`[data-index="${destination}"]`)
      ?.focus();
  };

  return (
    <div role="group" aria-label={label} className={className} onKeyDown={move}>
      {marks.map(({ name, count, chosen, step, place, onSelect }, i) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-current={chosen}
          className={mark}
          data-counted={count > 0}
          data-index={i}
          onClick={onSelect}
          onFocus={() => setReached(i)}
          style={
            {
              ...place,
              "--desktop": step.desktop,
              "--phone": step.phone,
            } as CSSProperties
          }
          tabIndex={i === reached ? 0 : -1}
        />
      ))}
      {children}
    </div>
  );
};

const Days = ({
  label,
  days,
  noun,
  daySteps,
  chosen,
  onSelect,
}: { label: string; days: YearDay[] } & Section): JSX.Element => (
  <Marks
    label={label}
    className={daily}
    sideways={7}
    marks={days.map(({ day, value, month, dayOfMonth, week, weekday }) => ({
      name: `${dayOfMonth} ${months[month - 1]} ${day.slice(0, 4)}: ${counted(value, noun)}`,
      count: value,
      chosen: isChosen([{ day, value }], chosen),
      step: stepFor(daySteps, value),
      place: {
        "--week": week,
        "--weekday": weekday,
        "--month": month,
        "--day": dayOfMonth,
      },
      onSelect: () => onSelect(day),
    }))}
  >
    {days
      .filter(({ dayOfMonth }) => dayOfMonth === 1)
      .map(({ month, week }) => {
        const name = months[month - 1]!;
        return (
          <span
            key={month}
            aria-hidden="true"
            className={credits}
            data-month={month}
            style={{ "--week": week, "--month": month } as CSSProperties}
          >
            {name.slice(0, 1)}
            <span className={monthRest}>{name.slice(1)}</span>
          </span>
        );
      })}
  </Marks>
);

const Weeks = ({
  label,
  days,
  noun,
  weekSteps,
  chosen,
  onSelectWeek,
}: { label: string; days: YearDay[] } & Section): JSX.Element => (
  <Marks
    label={label}
    className={weekly}
    sideways={1}
    marks={weeksOf(days).map((week, i) => {
      const count = totalOf(week);
      const quarter = Math.min(Math.floor(i / weeksInQuarter), 3);
      return {
        name: `Week ${i + 1}: ${counted(count, noun)}`,
        count,
        chosen: isChosen(week, chosen),
        step: stepFor(weekSteps, count),
        place: {
          "--quarter": quarter + 1,
          "--week-of-quarter": i - quarter * weeksInQuarter + 1,
        },
        onSelect: () => onSelectWeek(week),
      };
    })}
  />
);

const Year = ({
  year,
  current,
  data,
  ...section
}: {
  year: number;
  current: boolean;
  data: DayCount[];
} & Section): JSX.Element => {
  const [open, setOpen] = useState(false);
  const days = daysOfYear(year, data);
  const label = `${year}: ${counted(totalOf(days), section.noun)}`;

  return (
    <div className={yearClass} data-current={current} data-open={open}>
      {current && <span className={yearLabel}>{year}</span>}
      <button
        type="button"
        aria-expanded={open}
        aria-label={`${label}. ${open ? "Show by week" : "Show every day"}`}
        className={`${touchTarget} ${yearLabel}`}
        onClick={() => setOpen(!open)}
      >
        {year}
      </button>
      {(current || open) && <Days label={label} days={days} {...section} />}
      {!open && <Weeks label={label} days={days} {...section} />}
    </div>
  );
};

const Heatmap = ({
  data,
  currentYear,
  spot,
  ...section
}: {
  data: DayCount[];
  currentYear: number;
  spot: Spot;
} & Section): JSX.Element | null => {
  const first = data[0];
  if (!first) return null;
  const firstYear = Number(first.day.slice(0, 4));

  return (
    <div
      className={heatmap}
      style={
        {
          "--heatmap-fill": spotColour(spot),
          "--heatmap-outline": deepSpotColour(spot),
        } as CSSProperties
      }
    >
      {Array.from({ length: currentYear - firstYear + 1 }, (_, i) => {
        const year = currentYear - i;
        return (
          <Year
            key={year}
            year={year}
            current={i === 0}
            data={data}
            {...section}
          />
        );
      })}
    </div>
  );
};

export default Heatmap;
