import type { JSX, ReactNode } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import type { Spot } from "../tokens/tokens";
import { text } from "./media-entry.module.css";

interface EntryTextProps {
  title: ReactNode;
  titleStyle: string;
  spot: Spot;
  type: string;
  date: string;
  underDay?: boolean;
  credits?: ReactNode[];
  children?: ReactNode;
}

export const EntryText = ({
  title,
  titleStyle,
  spot,
  type,
  date,
  underDay,
  credits = [],
  children,
}: EntryTextProps): JSX.Element => {
  const Title = underDay ? "h3" : "h2";
  return (
    <div
      // Stryker disable next-line StringLiteral: visual only
      className={`h-entry ${text}`}
    >
      <Title className={titleStyle}>{title}</Title>
      <Credits
        spot={underDay ? spot : undefined}
        items={[type, !underDay && dateCredit(date), ...credits]}
      />
      {children}
    </div>
  );
};
