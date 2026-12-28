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
import { weighInFigures } from "./weigh-in-figures";
import { block, label } from "./weigh-ins-masthead.module.css";

const signed = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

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
  const found = weighInFigures(weighins);
  if (!found) return undefined;

  const { latest, average, trend, lowest, highest } = found;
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
        kilograms={latest.toFixed(1)}
      />
      <Figure
        icon={<AverageIcon />}
        name="Average"
        kilograms={average.toFixed(1)}
      />
      <Figure
        icon={<TrendIcon change={trend} />}
        name="Trend"
        kilograms={signed.format(trend)}
      />
      <Figure
        icon={<LowestIcon />}
        name="Lowest"
        kilograms={lowest.toFixed(1)}
      />
      <Figure
        icon={<HighestIcon />}
        name="Highest"
        kilograms={highest.toFixed(1)}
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
