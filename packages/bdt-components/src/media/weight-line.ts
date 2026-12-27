import type { Weighin } from "@tdee/types/src/bdt";

const RECENT = 14;
const LEFT = 8;
const RIGHT = 292;
const HEAVIEST = 20;
const LIGHTEST = 110;

export const WEIGHT_LINE_BOX = "0 0 300 130";

export const weightLine = (weighins: Weighin[]): string => {
  const weights = weighins.slice(-RECENT).map(({ weight }) => weight);
  const least = Math.min(...weights);
  const range = Math.max(...weights) - least || 1;
  const step = (RIGHT - LEFT) / Math.max(weights.length - 1, 1);

  return weights
    .map((weight, i) => {
      const x = LEFT + i * step;
      const y = LIGHTEST - ((weight - least) / range) * (LIGHTEST - HEAVIEST);
      return `${Number(x.toFixed(1))},${Number(y.toFixed(1))}`;
    })
    .join(" ");
};
