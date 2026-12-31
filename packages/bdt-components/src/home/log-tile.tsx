import type { JSX } from "react";
import type { LifelogItem, Weighin } from "@tdee/types/src/bdt";
import { ActivityTile } from "./activity-tile";
import { FilmTile } from "./film-tile";
import { PodcastTile } from "./podcast-tile";
import type { Place } from "./tile";
import { WeighinTile } from "./weighin-tile";

interface LogTileProps {
  item: LifelogItem;
  weighins: Weighin[];
  place: Place;
}

export const LogTile = ({
  item,
  weighins,
  place,
}: LogTileProps): JSX.Element => {
  const placed = { day: item.day, place };
  switch (item.kind) {
    case "film":
      return <FilmTile film={item.entry} {...placed} />;
    case "podcast":
      return <PodcastTile podcast={item.entry} {...placed} />;
    case "weighin":
      return (
        <WeighinTile weighin={item.entry} weighins={weighins} {...placed} />
      );
    case "activity":
      return <ActivityTile activity={item.entry} {...placed} />;
  }
};
