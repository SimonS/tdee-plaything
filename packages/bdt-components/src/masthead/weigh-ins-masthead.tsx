import type { JSX, ReactNode } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { SpotBlock } from "../spot-block/spot-block";
import {
  AverageIcon,
  HighestIcon,
  LatestIcon,
  LowestIcon,
  TrendIcon,
} from "./figure-icons";
import { Masthead } from "./masthead";
import { block, label } from "./weigh-ins-masthead.module.css";

const signed = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

const mean = (numbers: number[]): number =>
  numbers.reduce((total, number) => total + number, 0) / numbers.length;

type FigureProps = { icon: ReactNode; name: string; kilograms: string };

const Figure = ({ icon, name, kilograms }: FigureProps) => (
  <div>
    <dt className={label}>
      {icon}
      {name}
    </dt>
    <dd>{kilograms} kg</dd>
  </div>
);

const figures = (weighins: CalculatedWeighin[]) => {
  const latest = weighins.at(-1);
  if (!latest) return undefined;

  const weights = weighins.map(({ weight }) => weight);
  const trend = signed.format(
    latest.rollingAverage - weighins[0]!.rollingAverage,
  );
  return (
    <SpotBlock
      as="dl"
      spot="weigh-ins"
      className={block}
      aria-live="polite"
      aria-atomic="true"
    >
      <Figure
        icon={<LatestIcon />}
        name="Latest"
        kilograms={latest.weight.toFixed(1)}
      />
      <Figure
        icon={<AverageIcon />}
        name="Average"
        kilograms={mean(weights).toFixed(1)}
      />
      <Figure
        icon={<TrendIcon change={Number(trend)} />}
        name="Trend"
        kilograms={trend}
      />
      <Figure
        icon={<LowestIcon />}
        name="Lowest"
        kilograms={Math.min(...weights).toFixed(1)}
      />
      <Figure
        icon={<HighestIcon />}
        name="Highest"
        kilograms={Math.max(...weights).toFixed(1)}
      />
    </SpotBlock>
  );
};

export const WeighInsMasthead = ({
  weighins,
}: {
  weighins: CalculatedWeighin[];
}): JSX.Element => <Masthead title="Weigh ins" figure={figures(weighins)} />;

export default WeighInsMasthead;
