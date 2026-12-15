import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { formatDate } from "../dates/format-date";
import { PodcastSummary } from "@tdee/types/src/bdt";

interface PodcastProps {
  podcast: PodcastSummary;
}

export const PodcastEntry = ({ podcast }: PodcastProps): JSX.Element => {
  return (
    <article className="sidebar right">
      <div>
        <div>
          <div className="h-entry stack compressed">
            <header>
              <h2>{podcast.podcastTitle}</h2>
            </header>
            <Credits
              items={[
                "Listened",
                <time
                  key="date"
                  className="dt-published"
                  dateTime={podcast.listenDate}
                >
                  {formatDate(podcast.listenDate)}
                </time>,
                <a key="feed" href={podcast.episodeURL}>
                  {podcast.feedTitle}
                </a>,
              ]}
            />
          </div>
        </div>
        <div style={{ maxWidth: "154px" }}>
          <img
            src={
              podcast.feedImage
                ? podcast.feedImage
                : `https://placekitten.com/154/154?pod=${podcast.episodeURL}`
            }
            alt={podcast.feedTitle}
            className="poster-image"
            width={154}
            height={154}
          />
        </div>
      </div>
    </article>
  );
};
