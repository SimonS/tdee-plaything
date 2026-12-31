import type {
  Day,
  FilmSummary,
  LifelogItemOf,
  PodcastSummary,
} from "@tdee/types/src/bdt";
import { byDay } from "./lifelog";

export const summarisePodcast = ({
  day,
  entry: { podcastTitle, episodeURL, feedTitle, feedImage, feedImageSrcSet },
}: LifelogItemOf<"podcast">): PodcastSummary => ({
  day,
  podcastTitle,
  episodeURL,
  feedTitle,
  feedImage,
  feedImageSrcSet,
});

export const summariseFilm = ({
  day,
  entry: { filmTitle, year, rating, reviewLink, content, meta },
}: LifelogItemOf<"film">): FilmSummary => ({
  day,
  filmTitle,
  year,
  rating,
  reviewLink,
  hasReview: Boolean(content),
  meta: { image: meta.image },
});

export const podcastDays = (
  podcasts: LifelogItemOf<"podcast">[],
): Day<PodcastSummary>[] => byDay(podcasts.map(summarisePodcast));

export const filmDays = (films: LifelogItemOf<"film">[]): Day<FilmSummary>[] =>
  byDay(films.map(summariseFilm));
