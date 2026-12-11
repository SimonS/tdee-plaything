import type {
  Film,
  FilmSummary,
  Podcast,
  PodcastSummary,
} from "@tdee/types/src/bdt";

export const summarisePodcast = ({
  listenDate,
  podcastTitle,
  episodeURL,
  feedTitle,
  feedImage,
}: Podcast): PodcastSummary => ({
  listenDate,
  podcastTitle,
  episodeURL,
  feedTitle,
  feedImage,
});

export const summariseFilm = ({
  watchedDate,
  filmTitle,
  year,
  rating,
  reviewLink,
  content,
  meta,
}: Film): FilmSummary => ({
  watchedDate,
  filmTitle,
  year,
  rating,
  reviewLink,
  hasReview: Boolean(content),
  meta: { image: meta.image },
});
