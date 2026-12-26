import type { JSX } from "react";
import { InkIcon, inkFilter } from "./ink-block";
import { inked, picture, squarePicture } from "./media-entry.module.css";
import { SKETCH_HEIGHT, SKETCH_WIDTH } from "./sketch-route";
import { headphones } from "./tabler-icons";
import { spotColour } from "../tokens/tokens";

const clapperboard =
  "M4.1 10.2h15.8v9.7h-15.8z M4.1 13.8h15.8 M4.1 10.2l-.7 -3.1l15.5 -3.5l.7 3.1z M7.2 6.3l2.3 2.7 M11.5 5.3l2.3 2.7 M15.7 4.3l2.3 2.7";

const fallbacks = {
  films: { drawing: clapperboard, height: 450, shape: picture },
  podcasts: {
    drawing: headphones,
    height: 300,
    shape: `${picture} ${squarePicture}`,
  },
};

interface MissingPictureProps {
  spot: keyof typeof fallbacks;
  name: string;
}

export const MissingPicture = ({
  spot,
  name,
}: MissingPictureProps): JSX.Element => {
  const { drawing, height, shape } = fallbacks[spot];
  return (
    <svg
      className={`${shape} ${inked}`}
      style={{ backgroundColor: spotColour(spot) }}
      viewBox={`0 ${(SKETCH_HEIGHT - height) / 2} ${SKETCH_WIDTH} ${height}`}
      role="img"
      aria-label={name}
    >
      <g filter={inkFilter}>
        <InkIcon drawing={drawing} />
      </g>
    </svg>
  );
};
