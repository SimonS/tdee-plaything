import type { JSX } from "react";
import type { Weighin } from "@tdee/types/src/bdt";
import { SpotBlock } from "../spot-block/spot-block";
import { credits } from "../typography/credits.module.css";
import { EntryText } from "./entry-text";
import {
  entry,
  picture,
  squarePicture,
  textTitle,
  tile,
  tileFigure,
} from "./media-entry.module.css";

interface WeighinProps {
  weighin: Weighin;
}

export const WeighinEntry = ({ weighin }: WeighinProps): JSX.Element => (
  <article className={entry}>
    <SpotBlock
      as="div"
      spot="weigh-ins"
      className={`${picture} ${squarePicture} ${tile}`}
      aria-hidden="true"
    >
      <span className={tileFigure}>{weighin.weight}</span>
      <span className={credits}>KG</span>
    </SpotBlock>
    <EntryText
      title={`Weighed in at ${weighin.weight} kg`}
      titleStyle={textTitle}
      spot="weigh-ins"
      type="Weighed"
      date={weighin.weighinTime}
      underDay
      credits={[`${weighin.bodyFatPercentage}% body fat`]}
    />
  </article>
);
