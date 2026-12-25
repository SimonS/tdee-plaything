/* An exponentially weighted moving average: each day, the average moves a tenth of the way to the
 * latest weight. Source: https://www.fourmilab.ch/hackdiet/e4/
 */

import type { Weighin, CalculatedWeighin } from "@tdee/types/src/bdt";

const dailyPull = 0.1;
const millisecondsInADay = 24 * 60 * 60 * 1000;

const daysBetween = (from: Weighin, to: Weighin): number =>
  (new Date(to.weighinTime).getTime() - new Date(from.weighinTime).getTime()) /
  millisecondsInADay;

const averageWeights = (oldestFirst: Weighin[]): CalculatedWeighin[] => {
  let average = 0;
  return oldestFirst.map((weighin, i) => {
    const previous = oldestFirst[i - 1];
    const distanceKept = previous
      ? (1 - dailyPull) ** daysBetween(previous, weighin)
      : 0;
    average = weighin.weight + (average - weighin.weight) * distanceKept;
    return { ...weighin, averageWeight: Math.round(average * 10) / 10 };
  });
};

export default averageWeights;
