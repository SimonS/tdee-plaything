import type { JSX } from "react";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { EntryText } from "./entry-text";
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
    <img
      src={
        podcast.feedImage
          ? podcast.feedImage
          : // Stryker disable next-line StringLiteral: placeholder image
            `https://placekitten.com/154/154?pod=${encodeURIComponent(podcast.podcastTitle)}`
      }
      alt={podcast.feedTitle}
      // Stryker disable next-line StringLiteral: visual only
      className={`${picture} ${squarePicture}`}
      style={{ filter: tint("podcasts") }}
    />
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
