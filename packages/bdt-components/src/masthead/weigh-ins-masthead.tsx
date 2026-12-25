import type { JSX } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { formatDate } from "../dates/format-date";
import { credits } from "../typography/credits.module.css";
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

const asWritten = (weighinTime: string): string =>
  formatDate(weighinTime.slice(0, "yyyy-mm-ddThh:mm:ss".length));

const mean = (numbers: number[]): number =>
  numbers.reduce((total, number) => total + number, 0) / numbers.length;

const Figure = ({ name, kilograms }: { name: string; kilograms: string }) => (
  <div>
    <dt
      // Stryker disable next-line StringLiteral: visual only
      className={`${credits} ${label}`}
    >
      {name}
    </dt>
    <dd>{kilograms} kg</dd>
  </div>
);

const figures = ({ range, weighins }: WeighInsMastheadProps) => {
  const latest = weighins.at(-1);
  return (
    latest && (
      <dl className={block}>
        <Figure
          name={`Latest · ${asWritten(latest.weighinTime)}`}
          kilograms={latest.weight.toFixed(1)}
        />
        <Figure
          name={`Average · ${range}`}
          kilograms={mean(weighins.map(({ weight }) => weight)).toFixed(1)}
        />
        <Figure
          name={`Trend · ${range}`}
          kilograms={signed.format(
            latest.averageWeight - weighins[0]!.averageWeight,
          )}
        />
      </dl>
    )
  );
};

export const WeighInsMasthead = (props: WeighInsMastheadProps): JSX.Element => (
  <Masthead title="Weigh ins" figure={figures(props)} />
);

export default WeighInsMasthead;
