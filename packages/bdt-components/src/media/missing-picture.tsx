import type { CSSProperties, JSX } from "react";
import { Inked, InkIcon } from "./ink-block";
import { picture, squarePicture, strokeWidths } from "./media-entry.module.css";
import { headphones } from "./tabler-icons";
import { onSpotColour, spotColour } from "../tokens/tokens";

const clapperboard =
  "M4.1 10.2h15.8v9.7h-15.8z M4.1 13.8h15.8 M4.1 10.2l-.7 -3.1l15.5 -3.5l.7 3.1z M7.2 6.3l2.3 2.7 M11.5 5.3l2.3 2.7 M15.7 4.3l2.3 2.7";

const fallbacks = {
  films: { drawing: clapperboard, shape: picture },
  podcasts: { drawing: headphones, shape: `${picture} ${squarePicture}` },
};

interface MissingPictureProps {
  spot: keyof typeof fallbacks;
  name: string;
}

export const MissingPicture = ({
  spot,
  name,
}: MissingPictureProps): JSX.Element => {
  const { drawing, shape } = fallbacks[spot];
  const colours = {
    backgroundColor: spotColour(spot),
    "--ink-colour": onSpotColour(spot),
  } as CSSProperties;
  return (
    <svg
      className={`${shape} ${strokeWidths}`}
      style={colours}
      viewBox="0 -20 300 300"
      role="img"
      aria-label={name}
    >
      <Inked>
        <InkIcon drawing={drawing} />
      </Inked>
    </svg>
  );
};
