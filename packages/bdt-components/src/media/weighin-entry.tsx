import type { JSX } from "react";
import { Credits } from "../credits/credits";
import type { Weighin } from "@tdee/types/src/bdt";
import { credits } from "../typography/credits.module.css";
import {
  entry,
  picture,
  podcastTitle,
  squarePicture,
  text,
  tile,
  tileFigure,
} from "./media-entry.module.css";

interface WeighinProps {
  weighin: Weighin;
}

export const WeighinEntry = ({ weighin }: WeighinProps): JSX.Element => (
  <article className={entry}>
    <div className={`${picture} ${squarePicture} ${tile}`} aria-hidden="true">
      <span className={tileFigure}>{weighin.weight}</span>
      <span className={credits}>KG</span>
    </div>
    <div
      // Stryker disable next-line StringLiteral: visual only
      className={`h-entry ${text}`}
    >
      <h3 className={podcastTitle}>Weighed in at {weighin.weight} kg</h3>
      <Credits
        spot="weigh-ins"
        items={["Weighed", `${weighin.bodyFatPercentage}% body fat`]}
      />
    </div>
  </article>
);
