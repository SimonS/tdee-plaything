import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { tint } from "./tint-filters";
import {
  entry,
  picture,
  podcastTitle,
  squarePicture,
  text,
} from "./media-entry.module.css";

interface PodcastProps {
  podcast: PodcastSummary;
  underDay?: boolean;
}

export const PodcastEntry = ({
  podcast,
  underDay,
}: PodcastProps): JSX.Element => {
  const Title = underDay ? "h3" : "h2";
  return (
    <article className={entry}>
      <img
        src={
          podcast.feedImage
            ? podcast.feedImage
            : // Stryker disable next-line StringLiteral: placeholder image
              `https://placekitten.com/154/154?pod=${podcast.episodeURL}`
        }
        alt={podcast.feedTitle}
        // Stryker disable next-line StringLiteral: visual only
        className={`${picture} ${squarePicture}`}
        style={{ filter: tint("podcasts") }}
      />
      <div
        // Stryker disable next-line StringLiteral: visual only
        className={`h-entry ${text}`}
      >
        <Title className={podcastTitle}>{podcast.podcastTitle}</Title>
        <Credits
          spot={underDay && "podcasts"}
          items={[
            "Listened",
            !underDay && dateCredit(podcast.listenDate),
            <a key="feed" href={podcast.episodeURL}>
              {podcast.feedTitle}
            </a>,
          ]}
        />
      </div>
    </article>
  );
};
