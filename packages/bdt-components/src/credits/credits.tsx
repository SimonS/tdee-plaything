import { Fragment, type JSX, type ReactNode } from "react";
import { spotColour, type Spot } from "../tokens/tokens";
import { credits } from "../typography/credits.module.css";
import { Square } from "./square";

interface CreditsProps {
  items: ReactNode[];
  spot?: Spot | false;
}

const isPresent = (item: ReactNode): boolean =>
  item !== undefined && item !== null && item !== false && item !== "";

export const Credits = ({ items, spot }: CreditsProps): JSX.Element => (
  <p className={credits}>
    {spot && <Square colour={spotColour(spot)} />}
    {items.filter(isPresent).map((item, i) => (
      <Fragment key={i}>
        {i > 0 && " · "}
        {item}
      </Fragment>
    ))}
  </p>
);

export default Credits;
