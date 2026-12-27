import type { JSX } from "react";
import type { Weighin } from "@tdee/types/src/bdt";
import { WeightSketch } from "../media/weight-sketch";
import { Tile, type PlacedLog } from "./tile";
import { TileTitle } from "./tile-title";
import { unit } from "./weighin-tile.module.css";

interface WeighinTileProps extends PlacedLog {
  weighin: Weighin;
  weighins: Weighin[];
}

export const WeighinTile = ({
  weighin,
  weighins,
  ...placed
}: WeighinTileProps): JSX.Element => (
  <Tile
    {...placed}
    section="weigh-ins"
    type="Weighed"
    title={
      <TileTitle
        place={placed.place}
        text={weighin.weight.toFixed(1)}
        suffix={<span className={unit}>kg</span>}
      />
    }
    picture={
      <WeightSketch
        weighins={weighins}
        size={placed.place === "lead" ? "large" : "small"}
      />
    }
    shape={1.1}
    phoneShape={2}
  />
);
