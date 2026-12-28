import type { JSX } from "react";
import type { Weighin } from "@tdee/types/src/bdt";
import { WeightSketch } from "../media/weight-sketch";
import { Tile, type PlacedLog } from "./tile";
import { titleStyleFor } from "./title-style";
import { unit } from "./weighin-tile.module.css";

interface WeighinTileProps extends PlacedLog {
  weighin: Weighin;
  weighins: Weighin[];
}

export const WeighinTile = ({
  weighin,
  weighins,
  ...placed
}: WeighinTileProps): JSX.Element => {
  const kilograms = weighin.weight.toFixed(1);
  return (
    <Tile
      {...placed}
      section="weigh-ins"
      type="Weighed"
      title={
        <>
          {kilograms} <span className={unit}>kg</span>
        </>
      }
      titleStyle={titleStyleFor(kilograms, placed.place)}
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
