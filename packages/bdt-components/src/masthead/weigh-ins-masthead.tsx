import type { JSX } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { dayMonthAndYear, formatDate, inUtc } from "../dates/format-date";
import { SpotBlock } from "../spot-block/spot-block";
import { credits } from "../typography/credits.module.css";
import { lowestAndHighest } from "../visualisations/lowest-and-highest";
import type { WeighinRange } from "../visualisations/weighin-range";
import { Masthead } from "./masthead";
import { block, label } from "./weigh-ins-masthead.module.css";

type WeighInsMastheadProps = {
  range: WeighinRange;
  weighins: CalculatedWeighin[];
};

const signed = new Intl.NumberFormat("en-GB", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

const mean = (numbers: number[]): number =>
  numbers.reduce((total, number) => total + number, 0) / numbers.length;

type FigureProps = { name: string; detail: string; kilograms: string };

const Figure = ({ name, detail, kilograms }: FigureProps) => (
  <div>
    <dt
      // Stryker disable next-line StringLiteral: visual only
      className={`${credits} ${label}`}
    >
      {`${name} · ${detail.replaceAll(" ", "\u00a0")}`}
    </dt>
    <dd>{kilograms} kg</dd>
  </div>
);

const figures = ({ range, weighins }: WeighInsMastheadProps) => {
  const extremes = lowestAndHighest(weighins);
  if (!extremes) return undefined;

  const latest = weighins.at(-1)!;
  return (
    <SpotBlock
      as="dl"
      spot="weigh-ins"
      className={block}
      aria-live="polite"
      aria-atomic="true"
    >
      <Figure
        name="Latest"
        detail={formatDate(inUtc(latest.weighinTime))}
        kilograms={latest.weight.toFixed(1)}
      />
      <Figure
        name="Average"
        detail={range}
        kilograms={mean(weighins.map(({ weight }) => weight)).toFixed(1)}
      />
      <Figure
        name="Trend"
        detail={range}
        kilograms={signed.format(
          latest.rollingAverage - weighins[0]!.rollingAverage,
        )}
      />
      <Figure
        name="Lowest"
        detail={dayMonthAndYear(inUtc(extremes.lowest.weighinTime))}
        kilograms={extremes.lowest.weight.toFixed(1)}
      />
      <Figure
        name="Highest"
        detail={dayMonthAndYear(inUtc(extremes.highest.weighinTime))}
        kilograms={extremes.highest.weight.toFixed(1)}
      />
    </SpotBlock>
  );
};

export const WeighInsMasthead = (props: WeighInsMastheadProps): JSX.Element => (
  <Masthead title="Weigh ins" figure={figures(props)} />
);

export default WeighInsMasthead;
