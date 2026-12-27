import type { CSSProperties, JSX } from "react";
import { Inked, InkIcon } from "./ink-block";
import { strokeWidths } from "./media-entry.module.css";
import { headphones } from "./tabler-icons";
import { onSpotColour, spotColour } from "../tokens/tokens";

const clapperboard =
  "M4.1 10.2h15.8v9.7h-15.8z M4.1 13.8h15.8 M4.1 10.2l-.7 -3.1l15.5 -3.5l.7 3.1z M7.2 6.3l2.3 2.7 M11.5 5.3l2.3 2.7 M15.7 4.3l2.3 2.7";

const drawings = { films: clapperboard, podcasts: headphones };

interface MissingPictureProps {
  spot: keyof typeof drawings;
  name: string;
  className?: string;
}

export const MissingPicture = ({
  spot,
  name,
  className,
}: MissingPictureProps): JSX.Element => {
  const colours = {
    backgroundColor: spotColour(spot),
    "--ink-colour": onSpotColour(spot),
  } as CSSProperties;
  return (
    <svg
      className={[className, strokeWidths].join(" ")}
      style={colours}
      viewBox="0 -20 300 300"
      role="img"
      aria-label={name}
    >
      <Inked>
        <InkIcon drawing={drawings[spot]} />
      </Inked>
    </svg>
  );
};
