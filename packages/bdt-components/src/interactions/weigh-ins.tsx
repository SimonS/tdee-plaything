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
  dottedKey,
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
  { key: "average", label: "Average", mark: lineKey },
  { key: "bodyFat", label: "Body fat", mark: dottedKey },
];

const WeighIns = ({
  weighins,
}: {
  weighins: CalculatedWeighin[];
}): JSX.Element => {
  const [range, setRange] = useState<WeighinRange>("3 months");
  const [series, setSeries] = useState<SeriesVisibility>({
    weighIns: true,
    average: true,
    bodyFat: false,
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
