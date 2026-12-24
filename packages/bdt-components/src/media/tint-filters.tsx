import type { JSX } from "react";
import { colours, spotHex, type Spot } from "../tokens/tokens";

type ChannelIndex = 0 | 1 | 2;

const channel = (hex: string, offset: number): number =>
  Number((parseInt(hex.slice(offset, offset + 2), 16) / 255).toFixed(3));

const channels = (hex: string): [number, number, number] => [
  channel(hex, 1),
  channel(hex, 3),
  channel(hex, 5),
];

const luminance = [0.2126, 0.7152, 0.0722, 0, 0];
const toLuminance = [...luminance, ...luminance, ...luminance, 0, 0, 0, 1, 0];

const contrast = { slope: "1.2", intercept: "-0.08" };

const filterId = (spot: Spot): string => `tint-${spot}`;

export const tint = (spot: Spot): string => `url(#${filterId(spot)})`;

const TintFilter = ({ spot }: { spot: Spot }): JSX.Element => {
  const shades = [colours.ink, spotHex(spot), colours.ground].map(channels);
  const table = (index: ChannelIndex) =>
    shades.map((shade) => shade[index]).join(" ");

  return (
    <filter id={filterId(spot)} colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values={toLuminance.join(" ")} />
      <feComponentTransfer>
        <feFuncR type="linear" {...contrast} />
        <feFuncG type="linear" {...contrast} />
        <feFuncB type="linear" {...contrast} />
      </feComponentTransfer>
      <feComponentTransfer>
        <feFuncR type="table" tableValues={table(0)} />
        <feFuncG type="table" tableValues={table(1)} />
        <feFuncB type="table" tableValues={table(2)} />
      </feComponentTransfer>
    </filter>
  );
};

export const TintFilters = ({ spots }: { spots: Spot[] }): JSX.Element => (
  <svg
    width="0"
    height="0"
    aria-hidden="true"
    // Stryker disable next-line ObjectLiteral,StringLiteral: visual only
    style={{ position: "absolute" }}
  >
    <defs>
      {spots.map((spot) => (
        <TintFilter key={spot} spot={spot} />
      ))}
    </defs>
  </svg>
);

export default TintFilters;
