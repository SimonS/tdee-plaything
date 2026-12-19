import type { JSX } from "react";
import { colours, spotHex, type Spot } from "../tokens/tokens";

const channels = (hex: string): number[] =>
  [1, 3, 5].map((i) =>
    Number((parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(3)),
  );

const luminance = [0.2126, 0.7152, 0.0722, 0, 0];
const toLuminance = [...luminance, ...luminance, ...luminance, 0, 0, 0, 1, 0];

const contrast = { slope: "1.2", intercept: "-0.08" };

const filterId = (spot: Spot): string => `tint-${spot}`;

export const tint = (spot: Spot): string => `url(#${filterId(spot)})`;

const TintFilter = ({ spot }: { spot: Spot }): JSX.Element => {
  const [ink, tone, ground] = [colours.ink, spotHex(spot), colours.ground].map(
    channels,
  );
  const table = (channel: number) =>
    [ink, tone, ground].map((colour) => colour[channel]).join(" ");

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
  <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
    <defs>
      {spots.map((spot) => (
        <TintFilter key={spot} spot={spot} />
      ))}
    </defs>
  </svg>
);

export default TintFilters;
