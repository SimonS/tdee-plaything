import type { CalculatedWeighin } from "@tdee/types/src/bdt";

type WeighInFigures = {
  latest: number;
  average: number;
  trend: number;
  lowest: number;
  highest: number;
};

const toOneDecimal = (number: number): number => Number(number.toFixed(1));

const mean = (numbers: number[]): number =>
  numbers.reduce((total, number) => total + number, 0) / numbers.length;

export const weighInFigures = (
  oldestFirst: CalculatedWeighin[],
): WeighInFigures | undefined => {
  const latest = oldestFirst.at(-1);
  if (!latest) return undefined;

  const weights = oldestFirst.map(({ weight }) => weight);
  return {
    latest: latest.weight,
    average: mean(weights),
    trend: toOneDecimal(latest.rollingAverage - oldestFirst[0]!.rollingAverage),
    lowest: Math.min(...weights),
    highest: Math.max(...weights),
  };
};
