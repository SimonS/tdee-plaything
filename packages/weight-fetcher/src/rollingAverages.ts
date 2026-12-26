/* An exponentially weighted moving average. Source: https://www.fourmilab.ch/hackdiet/e4/ */

import type { Weighin, CalculatedWeighin } from "@tdee/types/src/bdt";

const dailyPull = 0.1;
const millisecondsInADay = 24 * 60 * 60 * 1000;

const daysBetween = (from: Weighin, to: Weighin): number =>
  (new Date(to.weighinTime).getTime() - new Date(from.weighinTime).getTime()) /
  millisecondsInADay;

const rollingAverages = (oldestFirst: Weighin[]): CalculatedWeighin[] => {
  let average = 0;
  return oldestFirst.map((weighin, i) => {
    const previous = oldestFirst[i - 1];
    const distanceKept = previous
      ? (1 - dailyPull) ** daysBetween(previous, weighin)
      : 0;
    average = weighin.weight + (average - weighin.weight) * distanceKept;
    return { ...weighin, rollingAverage: average };
  });
};

export default rollingAverages;
