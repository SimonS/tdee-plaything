import {
  type CalendarDatum,
  type CalendarSvgProps,
  ResponsiveCalendar,
  Calendar as NivoCalendar,
} from "@nivo/calendar";
import { interpolateRgb, quantize } from "d3-interpolate";
import { colours } from "../tokens/tokens";

const theme = {
  text: { fontFamily: "var(--face-text)", fill: colours.ink },
};

const heatStepCount = 5;

export const heatSteps = (spot: string, deep: string): string[] => {
  const darkest = interpolateRgb(deep, colours.ink)(0.5);
  return quantize(interpolateRgb(spot, darkest), heatStepCount);
};

export const dayRange = (
  data: CalendarDatum[],
): { from: string; to: string } | undefined => {
  const first = data[0];
  const last = data.at(-1);
  // Stryker disable next-line LogicalOperator: first and last are both set or both unset
  return first && last ? { from: first.day, to: last.day } : undefined;
};

const Calendar = ({
  data,
  from,
  to,
  shades,
  // Stryker disable next-line BooleanLiteral: visual only (responsive sizing and animation)
  responsive = true,
  onClick,
}: {
  data: CalendarDatum[];
  from: Date | string;
  to: Date | string;
  shades: [spot: string, deep: string];
  responsive?: boolean;
  onClick?: CalendarSvgProps["onClick"];
}) => {
  const fromYear = new Date(from).getFullYear();
  const toYear = new Date(to).getFullYear();
  const yearsToDisplay = toYear - fromYear + 1;
  const baseSize = 145;
  // this gives a crude approximation of the height. It's not perfect.
  // will need adjusting if and when we modify the sizing.
  const height = yearsToDisplay * baseSize - (yearsToDisplay - 1) * 10;
  const calendarProps = {
    data,
    from,
    to,
    // Stryker disable next-line ObjectLiteral: visual only
    margin: { top: 20, right: 0, bottom: 20, left: 20 },
    monthBorderColor: colours.ground,
    dayBorderWidth: 2,
    dayBorderColor: colours.ground,
    emptyColor: colours.wash,
    colors: heatSteps(...shades),
    minValue: 1,
    // nivo's scale puts every day in the last step when min and max are equal.
    maxValue: Math.max(2, ...data.map(({ value }) => value)),
    theme,
    onClick,
  };

  return (
    <div
      style={{
        width: "100%",
        height: `${height}px`,
      }}
      data-testid="calendar-root"
    >
      {responsive ? (
        <ResponsiveCalendar {...calendarProps} />
      ) : (
        <NivoCalendar {...calendarProps} height={600} width={600} />
      )}
    </div>
  );
};

export default Calendar;
