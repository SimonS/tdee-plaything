import type { JSX } from "react";
import type { Podcast } from "@tdee/types/src/bdt";
import { PodcastPicture } from "../media/podcast-picture";
import { episode } from "./podcast-tile.module.css";
import { Tile, type PlacedLog } from "./tile";
import { titleStyleFor } from "./title-style";

export const PodcastTile = ({
  podcast,
  ...placed
}: PlacedLog & { podcast: Podcast }): JSX.Element => (
  <Tile
    {...placed}
    section="podcasts"
    type="Listened"
    title={podcast.podcastTitle}
    titleStyle={
      placed.place === "lead"
        ? titleStyleFor(podcast.podcastTitle, "lead")
        : episode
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
