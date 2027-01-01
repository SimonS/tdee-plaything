import type { JSX } from "react";
import { spotColour, type Spot } from "../tokens/tokens";
import { Square } from "./square";
import { mark } from "./spot-mark.module.css";

export const SpotMark = ({ spot }: { spot: Spot }): JSX.Element => (
  <span className={mark}>
    <Square colour={spotColour(spot)} />
  </span>
);
