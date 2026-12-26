import type { JSX } from "react";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { EntryText } from "./entry-text";
import { MissingPicture } from "./missing-picture";
import { tint } from "./tint-filters";
import {
  entry,
  picture,
  squarePicture,
  textTitle,
} from "./media-entry.module.css";

interface PodcastProps {
  podcast: PodcastSummary;
  underDay?: boolean;
}

export const PodcastEntry = ({
  podcast,
  underDay,
}: PodcastProps): JSX.Element => (
  <article className={entry}>
    {podcast.feedImage ? (
      <img
        src={podcast.feedImage}
        alt={podcast.feedTitle}
        // Stryker disable next-line StringLiteral: visual only
        className={`${picture} ${squarePicture}`}
        style={{ filter: tint("podcasts") }}
      />
    ) : (
      <MissingPicture
        spot="podcasts"
        name={`No artwork for ${podcast.feedTitle || podcast.podcastTitle}`}
      />
    )}
    <EntryText
      title={podcast.podcastTitle}
      titleStyle={textTitle}
      spot="podcasts"
      type="Listened"
      date={podcast.listenDate}
      underDay={underDay}
      credits={[
        podcast.episodeURL ? (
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
