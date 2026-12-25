import type { JSX } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate } from "../dates/format-date";
import { colours } from "../tokens/tokens";
import { graph } from "./weight-graph.module.css";
import { type WeighinRange, weighinsInRange } from "./weighin-range";

export type SeriesVisibility = { weighIns: boolean; trend: boolean };

type WeightGraphProps = {
  weighins: CalculatedWeighin[];
  range: WeighinRange;
  series: SeriesVisibility;
};

const evenlySpread = (first: number, last: number): number[] => [
  ...new Set([0, 1, 2, 3].map((i) => first + ((last - first) * i) / 3)),
];

const dayAndMonth = (time: number): string =>
  formatDate(time).split(" ").slice(1, 3).join(" ");

const monthAndYear = (time: number): string =>
  formatDate(time).split(" ").slice(2).join(" ");

const WeightGraph = ({
  weighins,
  range,
  series,
}: WeightGraphProps): JSX.Element => {
  const data = weighinsInRange(range, weighins).map((weighin) => ({
    ...weighin,
    weighinTime: new Date(weighin.weighinTime).getTime(),
  }));
  if (data.length === 0) return <p>No data to display</p>;

  const times = data.map(({ weighinTime }) => weighinTime);
  const [first, last] = [Math.min(...times), Math.max(...times)];
  const everything = range === "Since 2019";

  return (
    <div className={graph}>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart
          data={data}
          // Stryker disable next-line ObjectLiteral,UnaryOperator: visual only
          margin={{ top: 8, right: 32, bottom: 0, left: -16 }}
        >
          <CartesianGrid vertical={false} stroke={colours.wash} />
          <XAxis
            dataKey="weighinTime"
            type="number"
            scale="time"
            domain={[first, last]}
            ticks={evenlySpread(first, last)}
            tickMargin={8}
            tickFormatter={everything ? monthAndYear : dayAndMonth}
            // Stryker disable next-line BooleanLiteral: visual only
            tickLine={false}
            // Stryker disable next-line BooleanLiteral: visual only
            axisLine={false}
          />
          <YAxis
            // Stryker disable next-line StringLiteral: Recharts fits an unknown bound to the data too
            domain={["auto", "auto"]}
            allowDecimals={false}
            // Stryker disable next-line BooleanLiteral: visual only
            tickLine={false}
            // Stryker disable next-line BooleanLiteral: visual only
            axisLine={false}
          />
          <Tooltip labelFormatter={(time) => formatDate(time as number)} />
          {series.trend && (
            <Line
              name="Trend"
              dataKey="weightTrend"
              unit=" kg"
              type="linear"
              stroke={colours.spotWeighInsDeep}
              strokeWidth={4}
              strokeLinejoin="round"
              dot={false}
              // Stryker disable next-line BooleanLiteral: visual only
              isAnimationActive={false}
            />
          )}
          {series.weighIns && (
            <Line
              name="Weigh-in"
              dataKey="weight"
              unit=" kg"
              stroke="none"
              dot={{ r: everything ? 1.5 : 3.5, fill: colours.ink }}
              // Stryker disable next-line ObjectLiteral: visual only
              activeDot={{ fill: colours.ink }}
              // Stryker disable next-line BooleanLiteral: visual only
              isAnimationActive={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default WeightGraph;
