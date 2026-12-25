import type { JSX } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { formatDate } from "../dates/format-date";
import { credits } from "../typography/credits.module.css";
import { Masthead } from "./masthead";
import { block, figures, label } from "./weigh-ins-masthead.module.css";

// Stryker disable next-line StringLiteral: visual only
const labelStyle = `${credits} ${label}`;

const Figure = ({ name, kilograms }: { name: string; kilograms: number }) => (
  <div>
    <dt className={labelStyle}>{name}</dt>
    <dd>{kilograms.toFixed(1)} kg</dd>
  </div>
);

const Latest = ({ weighinTime, weight, averageWeight }: CalculatedWeighin) => (
  <div className={block}>
    <p className={labelStyle}>{formatDate(weighinTime)}</p>
    <dl className={figures}>
      <Figure name="Weight" kilograms={weight} />
      <Figure name="Average" kilograms={averageWeight} />
    </dl>
  </div>
);

export const WeighInsMasthead = ({
  latest,
}: {
  latest?: CalculatedWeighin;
}): JSX.Element => (
  <Masthead title="Weigh ins" figure={latest && <Latest {...latest} />} />
);

export default WeighInsMasthead;
