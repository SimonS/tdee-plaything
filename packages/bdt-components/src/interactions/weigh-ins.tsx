import { type JSX, type ReactNode, useState } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { spacedRow } from "../layouts/spaced-row.module.css";
import WeighInsMasthead from "../masthead/weigh-ins-masthead";
import { credits } from "../typography/credits.module.css";
import {
  type WeighinRange,
  ranges,
  weighinsInRange,
} from "../visualisations/weighin-range";
import { WeightExtremes } from "../visualisations/weight-extremes";
import WeightGraph, {
  type SeriesVisibility,
} from "../visualisations/weight-graph";
import { touchTarget } from "./touch-target.module.css";
import {
  control,
  dotKey,
  dottedKey,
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

const ControlGroup = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className={spacedRow} role="group" aria-label={label}>
    {children}
  </div>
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
        <ControlGroup label="Date range">
          {ranges.map((option) => (
            <Control
              key={option}
              pressed={option === range}
              onPress={() => setRange(option)}
            >
              {option}
            </Control>
          ))}
        </ControlGroup>
        <WeightExtremes weighins={inRange} />
        <WeightGraph weighins={inRange} series={series} />
        <ControlGroup label="Series">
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
        </ControlGroup>
        {children}
      </div>
    </>
  );
};

export default WeighIns;
