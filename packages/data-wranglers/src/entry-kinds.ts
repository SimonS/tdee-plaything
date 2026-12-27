import type {
  Activity,
  Film,
  LifelogEntry,
  Podcast,
  Weighin,
} from "@tdee/types/src/bdt";

export const isPodcast = (entry: LifelogEntry): entry is Podcast =>
  (entry as Podcast).episodeURL !== undefined;

export const isFilm = (entry: LifelogEntry): entry is Film =>
  (entry as Film).watchedDate !== undefined;

export const isWeighin = (entry: LifelogEntry): entry is Weighin =>
  (entry as Weighin).weighinTime !== undefined;

export const isActivity = (entry: LifelogEntry): entry is Activity =>
  (entry as Activity).startDateLocalIso !== undefined;
