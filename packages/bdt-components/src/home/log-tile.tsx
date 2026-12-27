import type { JSX } from "react";
import type { LifelogItem, Weighin } from "@tdee/types/src/bdt";
import {
  isFilm,
  isPodcast,
  isWeighin,
} from "@tdee/data-wranglers/src/entry-kinds";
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
  item: { day, entry },
  weighins,
  place,
}: LogTileProps): JSX.Element => {
  const placed = { day, place };
  if (isFilm(entry)) return <FilmTile film={entry} {...placed} />;
  if (isPodcast(entry)) return <PodcastTile podcast={entry} {...placed} />;
  if (isWeighin(entry))
    return <WeighinTile weighin={entry} weighins={weighins} {...placed} />;
  return <ActivityTile activity={entry} {...placed} />;
};
