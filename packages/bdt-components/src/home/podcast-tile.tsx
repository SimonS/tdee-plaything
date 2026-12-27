import type { JSX } from "react";
import type { Podcast } from "@tdee/types/src/bdt";
import { PodcastPicture } from "../media/podcast-picture";
import { episode } from "./podcast-tile.module.css";
import { Tile, type PlacedLog } from "./tile";
import { TileTitle } from "./tile-title";

export const PodcastTile = ({
  podcast,
  ...placed
}: PlacedLog & { podcast: Podcast }): JSX.Element => (
  <Tile
    {...placed}
    section="podcasts"
    type="Listened"
    title={
      placed.place === "lead" ? (
        <TileTitle place="lead" text={podcast.podcastTitle} />
      ) : (
        <h2 className={episode}>{podcast.podcastTitle}</h2>
      )
    }
    detail={podcast.feedTitle}
    picture={
      <PodcastPicture
        podcast={podcast}
        sizes="(min-width: 600px) 480px, 100vw"
        alt=""
      />
    }
    shape={1}
  />
);
