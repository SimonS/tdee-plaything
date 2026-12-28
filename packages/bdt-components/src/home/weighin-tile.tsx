import type { JSX } from "react";
import type { Weighin } from "@tdee/types/src/bdt";
import { WeightSketch } from "../media/weight-sketch";
import { Tile, type PlacedLog } from "./tile";
import { titleStyleFor } from "./title-style";
import { Kilograms } from "../typography/kilograms";

interface WeighinTileProps extends PlacedLog {
  weighin: Weighin;
  weighins: Weighin[];
}

export const WeighinTile = ({
  weighin,
  weighins,
  ...placed
}: WeighinTileProps): JSX.Element => {
  return (
    <Tile
      {...placed}
      section="weigh-ins"
      type="Weighed"
      title={<Kilograms weight={weighin.weight} />}
      titleStyle={titleStyleFor(weighin.weight.toFixed(1), placed.place)}
      picture={
        <WeightSketch
          weighins={weighins}
          size={placed.place === "lead" ? "large" : "small"}
        />
      }
      shape={1.1}
    />
  );
};
