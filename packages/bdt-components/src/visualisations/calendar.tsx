import React from "react";
import {
  CalendarDatum,
  ResponsiveCalendar,
  Calendar as NivoCalendar,
  Datum,
} from "@nivo/calendar";
import { colours } from "../tokens/tokens";

const gradients = [
  colours.bdtYellow,
  colours.heat1,
  colours.heat2,
  colours.heat3,
  colours.bdtRed,
];

const Calendar = ({
  data,
  from,
  to,
  responsive = true,
  onClick,
}: {
  data: CalendarDatum[];
  from: Date | string;
  to: Date | string;
  responsive?: boolean;
  onClick?: (
    datum: Datum,
    e: React.MouseEvent<SVGRectElement, MouseEvent>,
  ) => void;
}) => {
  const fromYear = new Date(from).getFullYear();
  const toYear = new Date(to).getFullYear();
  const yearsToDisplay = toYear - fromYear + 1;
  const baseSize = 145;
  // this gives a crude approximation of the height. It's not perfect.
  // will need adjusting if and when we modify the sizing.
  const height = yearsToDisplay * baseSize - (yearsToDisplay - 1) * 10;

  return (
    <div
      style={{
        width: "100%",
        height: `${height}px`,
      }}
      data-testid="calendar-root"
    >
      {responsive ? (
        <ResponsiveCalendar
          data={data}
          from={from}
          to={to}
          margin={{ top: 20, right: 0, bottom: 20, left: 20 }}
          monthBorderColor={colours.white}
          dayBorderWidth={2}
          dayBorderColor={colours.white}
          emptyColor={colours.grey}
          colors={gradients}
          onClick={onClick}
        />
      ) : (
        <NivoCalendar
          data={data}
          from={from}
          to={to}
          height={600}
          width={600}
          margin={{ top: 20, right: 0, bottom: 20, left: 20 }}
          monthBorderColor={colours.white}
          dayBorderWidth={2}
          dayBorderColor={colours.white}
          emptyColor={colours.grey}
          colors={gradients}
          onClick={onClick}
        />
      )}
    </div>
  );
};

export default Calendar;
