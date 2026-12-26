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
import {
  dayAndMonth,
  formatDate,
  inUtc,
  monthAndYear,
} from "../dates/format-date";
import { colours } from "../tokens/tokens";
import { graph } from "./weight-graph.module.css";

export type SeriesVisibility = {
  weighIns: boolean;
  rollingAverage: boolean;
  bodyFat: boolean;
};

type WeightGraphProps = {
  weighins: CalculatedWeighin[];
  series: SeriesVisibility;
};

const longestSpanLabelledByDay = 184 * 24 * 60 * 60 * 1000;
const mostLargeDots = 150;

const evenlySpread = (
  first: number,
  last: number,
  labelOf: (time: number) => string,
): number[] => {
  const times = [0, 1, 2, 3].map((i) => first + ((last - first) * i) / 3);
  const labels = times.map(labelOf);
  return times.filter((_, i) => labels[i] !== labels[i - 1]);
};

const WeightGraph = ({ weighins, series }: WeightGraphProps): JSX.Element => {
  const data = weighins.map((weighin) => ({
    ...weighin,
    weighinTime: new Date(weighin.weighinTime).getTime(),
  }));
  if (data.length === 0) return <p>No data to display</p>;

  const times = data.map(({ weighinTime }) => weighinTime);
  const [first, last] = [Math.min(...times), Math.max(...times)];
  const datePart =
    last - first > longestSpanLabelledByDay ? monthAndYear : dayAndMonth;
  const dateLabel = (time: number) => datePart(inUtc(time));
  const weightAxis =
    series.weighIns || series.rollingAverage || !series.bodyFat;

  return (
    <div className={graph}>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart
          data={data}
          // Stryker disable next-line ObjectLiteral: visual only
          margin={{
            top: 8,
            right: series.bodyFat && weightAxis ? 0 : 32,
            bottom: 0,
            left: 0,
          }}
        >
          <CartesianGrid
            vertical={false}
            stroke={colours.wash}
            yAxisId={weightAxis ? "weight" : "bodyFat"}
          />
          <XAxis
            dataKey="weighinTime"
            type="number"
            scale="time"
            domain={[first, last]}
            ticks={evenlySpread(first, last, dateLabel)}
            tickMargin={8}
            tickFormatter={dateLabel}
            // Stryker disable next-line BooleanLiteral: visual only
            tickLine={false}
            // Stryker disable next-line BooleanLiteral: visual only
            axisLine={false}
          />
          {weightAxis && (
            <YAxis
              yAxisId="weight"
              width={44}
              // Stryker disable next-line StringLiteral: Recharts fits an unknown bound to the data too
              domain={["auto", "auto"]}
              allowDecimals={false}
              // Stryker disable next-line BooleanLiteral: visual only
              tickLine={false}
              // Stryker disable next-line BooleanLiteral: visual only
              axisLine={false}
            />
          )}
          {series.bodyFat && (
            <YAxis
              yAxisId="bodyFat"
              orientation={weightAxis ? "right" : "left"}
              width={44}
              // Stryker disable next-line StringLiteral: Recharts fits an unknown bound to the data too
              domain={["auto", "auto"]}
              allowDecimals={false}
              unit="%"
              // Stryker disable next-line BooleanLiteral: visual only
              tickLine={false}
              // Stryker disable next-line BooleanLiteral: visual only
              axisLine={false}
            />
          )}
          <Tooltip
            labelFormatter={(time) => formatDate(inUtc(time as number))}
            formatter={(value) => (value as number).toFixed(1)}
          />
          {series.bodyFat && (
            <Line
              name="Body fat"
              dataKey="bodyFatPercentage"
              yAxisId="bodyFat"
              unit="%"
              type="monotone"
              stroke={colours.muted}
              strokeWidth={2}
              strokeDasharray="1 6"
              strokeLinecap="round"
              dot={false}
              // Stryker disable next-line BooleanLiteral: visual only
              isAnimationActive={false}
            />
          )}
          {series.rollingAverage && (
            <Line
              name="Rolling average"
              dataKey="rollingAverage"
              yAxisId="weight"
              unit=" kg"
              type="monotone"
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
              yAxisId="weight"
              unit=" kg"
              stroke="none"
              dot={{
                r: data.length > mostLargeDots ? 1.5 : 3.5,
                fill: colours.ink,
              }}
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
