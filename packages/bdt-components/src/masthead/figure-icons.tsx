import type { JSX, ReactNode } from "react";
import { icon } from "./figure-icons.module.css";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg className={icon} viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
);

export const LatestIcon = (): JSX.Element => (
  <Icon>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 6v6l4 3" />
  </Icon>
);

export const AverageIcon = (): JSX.Element => (
  <Icon>
    <path d="M3 12h18M8 2l4 4 4-4M8 22l4-4 4 4" />
  </Icon>
);

const falling = "2,5 9,12 13,9 22,19";
const level = "2,12 9,9 15,15 22,12";
const rising = "2,19 9,12 13,15 22,5";

const slopeFor = (change: number): string => {
  if (change < 0) return falling;
  if (change > 0) return rising;
  return level;
};

export const TrendIcon = ({ change }: { change: number }): JSX.Element => (
  <Icon>
    <polyline points={slopeFor(change)} />
  </Icon>
);

export const LowestIcon = (): JSX.Element => (
  <Icon>
    <path d="M12 2v13M6 9l6 6 6-6M3 21h18" />
  </Icon>
);

export const HighestIcon = (): JSX.Element => (
  <Icon>
    <path d="M12 22V9M6 15l6-6 6 6M3 3h18" />
  </Icon>
);
