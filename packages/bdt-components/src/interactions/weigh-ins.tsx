import { type JSX, type ReactNode, useState } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import WeighInsMasthead from "../masthead/weigh-ins-masthead";
import { credits } from "../typography/credits.module.css";
import {
  type WeighinRange,
  ranges,
  weighinsInRange,
} from "../visualisations/weighin-range";
import WeightGraph, {
  type SeriesVisibility,
} from "../visualisations/weight-graph";
import { touchTarget } from "./touch-target.module.css";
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
    className={`${credits} ${touchTarget} ${control}`}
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
  { key: "rollingAverage", label: "Rolling average", mark: lineKey },
  { key: "bodyFat", label: "Body fat", mark: dottedKey },
];

const WeighIns = ({
  weighins,
  children,
}: {
  weighins: CalculatedWeighin[];
  children?: ReactNode;
}): JSX.Element => {
  const [range, setRange] = useState<WeighinRange>("3 months");
  const [series, setSeries] = useState<SeriesVisibility>({
    weighIns: true,
    rollingAverage: true,
    bodyFat: false,
  });

  const inRange = weighinsInRange(range, weighins);

  return (
    <>
      <WeighInsMasthead range={range} weighins={inRange} />
      <div className={weighIns}>
        {children}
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
        <WeightGraph weighins={inRange} series={series} />
      </div>
    </>
  );
};

export default WeighIns;
