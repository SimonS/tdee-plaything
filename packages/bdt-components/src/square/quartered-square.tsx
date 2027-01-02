import type { JSX } from "react";
import { spotColour, type Spot } from "../tokens/tokens";
import { quarters } from "./quartered-square.module.css";
import { Square } from "./square";

export const QuarteredSquare = ({
  spots,
}: {
  spots: [Spot, Spot, Spot, Spot];
}): JSX.Element => (
  <span className={quarters}>
    {spots.map((spot) => (
      <Square key={spot} colour={spotColour(spot)} />
    ))}
  </span>
);
