import { Fragment, type JSX, type ReactNode } from "react";
import { credits } from "../typography/credits.module.css";

const isPresent = (item: ReactNode): boolean =>
  item !== undefined && item !== null && item !== false && item !== "";

export const Credits = ({ items }: { items: ReactNode[] }): JSX.Element => (
  <p className={credits}>
    {items.filter(isPresent).map((item, i) => (
      <Fragment key={i}>
        {i > 0 && " · "}
        {item}
      </Fragment>
    ))}
  </p>
);

export default Credits;
