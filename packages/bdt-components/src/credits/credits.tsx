import { Fragment, type JSX, type ReactNode } from "react";
import { Square } from "../square/square";
import { spotColour, type Spot } from "../tokens/tokens";
import { credits } from "../typography/credits.module.css";
import { mark } from "./credits.module.css";

interface CreditsProps {
  items: ReactNode[];
  spot?: Spot;
}

const isPresent = (item: ReactNode): boolean =>
  item !== undefined && item !== null && item !== false && item !== "";

export const Credits = ({ items, spot }: CreditsProps): JSX.Element => (
  <p className={credits}>
    {spot && (
      <span className={mark}>
        <Square colour={spotColour(spot)} />
      </span>
    )}
    {items.filter(isPresent).map((item, i) => (
      <Fragment key={i}>
        {i > 0 && " · "}
        {item}
      </Fragment>
    ))}
  </p>
);

export default Credits;
