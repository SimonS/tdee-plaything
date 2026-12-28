import type { JSX } from "react";
import type { CalculatedWeighin } from "@tdee/types/src/bdt";
import { formatDate, inUtc } from "../dates/format-date";
import { credits } from "../typography/credits.module.css";
import { extremes, reading, unit } from "./weight-extremes.module.css";

const Extreme = ({
  name,
  weighin: { weight, weighinTime },
}: {
  name: string;
  weighin: CalculatedWeighin;
}) => (
  <div className={reading}>
    <dt>{name}</dt>
    <dd>
      {weight.toFixed(1)} <span className={unit}>kg</span> ·{" "}
      {formatDate(inUtc(weighinTime))}
    </dd>
  </div>
);

export const WeightExtremes = ({
  weighins: [first, ...later],
}: {
  weighins: CalculatedWeighin[];
}): JSX.Element | null => {
  if (!first) return null;
  const lowest = later.reduce(
    (low, weighin) => (weighin.weight <= low.weight ? weighin : low),
    first,
  );
  const highest = later.reduce(
    (high, weighin) => (weighin.weight >= high.weight ? weighin : high),
    first,
  );

  return (
    <dl
      // Stryker disable next-line StringLiteral: visual only
      className={`${credits} ${extremes}`}
    >
      <Extreme name="Lowest" weighin={lowest} />
      <Extreme name="Highest" weighin={highest} />
    </dl>
  );
};
