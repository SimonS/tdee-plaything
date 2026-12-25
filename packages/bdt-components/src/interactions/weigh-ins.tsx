import { type JSX, type ReactNode, useState } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { credits } from "../typography/credits.module.css";
import { type WeighinRange, ranges } from "../visualisations/weighin-range";
import WeightGraph, {
  type SeriesVisibility,
} from "../visualisations/weight-graph";
import {
  control,
  controls,
  dotKey,
  group,
  lineKey,
  weighIns,
} from "./weigh-ins.module.css";

type ControlProps = {
  pressed: boolean;
  onPress: () => void;
  children: ReactNode;
};

const Control = ({ pressed, onPress, children }: ControlProps) => (
  <button
    type="button"
    // Stryker disable next-line StringLiteral: visual only
    className={`${credits} ${control}`}
    aria-pressed={pressed}
    onClick={onPress}
  >
    {children}
  </button>
);

const allSeries: {
  key: keyof SeriesVisibility;
  label: string;
  mark: string;
}[] = [
  { key: "weighIns", label: "Weigh-ins", mark: dotKey },
  { key: "trend", label: "Trend", mark: lineKey },
];

const WeighIns = ({
  weighins,
}: {
  weighins: CalculatedWeighin[];
}): JSX.Element => {
  const [range, setRange] = useState<WeighinRange>("6 weeks");
  const [series, setSeries] = useState<SeriesVisibility>({
    weighIns: true,
    trend: true,
  });

  return (
    <div className={weighIns}>
      <div className={controls}>
        <div className={group} role="group" aria-label="Date range">
          {ranges.map((option) => (
            <Control
              key={option}
              pressed={option === range}
              onPress={() => setRange(option)}
            >
              {option}
            </Control>
          ))}
        </div>
        <div className={group} role="group" aria-label="Series">
          {allSeries.map(({ key, label, mark }) => (
            <Control
              key={key}
              pressed={series[key]}
              onPress={() => setSeries({ ...series, [key]: !series[key] })}
            >
              <span className={mark} aria-hidden="true" />
              {label}
            </Control>
          ))}
        </div>
      </div>
      <WeightGraph weighins={weighins} range={range} series={series} />
    </div>
  );
};

export default WeighIns;
