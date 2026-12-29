import type { JSX } from "react";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { EntryText } from "./entry-text";
import { PodcastPicture } from "./podcast-picture";
import {
  entry,
  picture,
  squarePicture,
  textTitle,
} from "./media-entry.module.css";

const thumbnail = "112px";
const listedArtwork = `(min-width: 1100px) 320px, (min-width: 600px) 572px, ${thumbnail}`;

interface PodcastProps {
  podcast: PodcastSummary;
  underDay?: boolean;
}

export const PodcastEntry = ({
  podcast,
  underDay,
}: PodcastProps): JSX.Element => (
  <article className={entry}>
    <PodcastPicture
      podcast={podcast}
      sizes={underDay ? thumbnail : listedArtwork}
      alt={podcast.feedTitle}
      // Stryker disable next-line StringLiteral: visual only
      className={`${picture} ${squarePicture}`}
    />
    <EntryText
      title={podcast.podcastTitle}
      titleStyle={textTitle}
      spot="podcasts"
      type="Listened"
      date={podcast.listenDate}
      underDay={underDay}
      credits={[
        podcast.feedTitle && podcast.episodeURL ? (
          <a key="feed" href={podcast.episodeURL}>
            {podcast.feedTitle}
          </a>
        ) : (
          podcast.feedTitle
        ),
      ]}
    />
  </article>
);
