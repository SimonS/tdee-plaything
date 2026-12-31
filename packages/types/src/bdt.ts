export interface PageInfo {
  endCursor: string;
  startCursor: string;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface WPTaxonomyTerm {
  name: string;
  slug: string;
}

export interface Podcast {
  listenDate: string;
  podcastTitle: string;
  content: string;
  overcastURL: string | null;
  feedURL: string | null;
  episodeURL: string | null;
  feedTitle: string;
  feedImage: string;
  feedImageSrcSet?: string;
}

export type PodcastSummary = { day: IsoDate } & Pick<
  Podcast,
  "podcastTitle" | "episodeURL" | "feedTitle" | "feedImage" | "feedImageSrcSet"
>;

export type FilmSummary = { day: IsoDate } & Pick<
  Film,
  "filmTitle" | "year" | "rating" | "reviewLink"
> & { hasReview: boolean; meta: Pick<Film["meta"], "image"> };

export type IsoDate = string;

export type DayRange = { from: IsoDate; to: IsoDate };

export type DayCount = { day: IsoDate; value: number };

export type Day<T> = { day: IsoDate; entries: T[] };

export interface WPPage {
  id: string;
  title: string;
  content: string;
  slug: string;
}

export interface WPPost {
  id: string;
  title: string | null;
  slug: string;
  date: string; // ISO string e.g. "2016-02-15T10:00:00"
  content: string | null;
  tags: { nodes: WPTaxonomyTerm[] };
  categories: { nodes: WPTaxonomyTerm[] };
  postFormats: { nodes: Pick<WPTaxonomyTerm, "slug">[] };
}

export interface Film {
  watchedDate: string;
  filmTitle: string;
  year: number;
  rating: number;
  reviewLink: string;
  content: string;
  meta: {
    image: string | null;
    runtime: number;
    original_language: string;
  };
}

export interface Weighin {
  weighinTime: string;
  weight: number;
  bodyFatPercentage: number;
}

type Logged<K extends string, T> = { day: IsoDate; kind: K; entry: T };

export type LifelogItem =
  | Logged<"film", Film>
  | Logged<"podcast", Podcast>
  | Logged<"activity", Activity>
  | Logged<"weighin", Weighin>;

export type LifelogItemOf<K extends LifelogItem["kind"]> = Extract<
  LifelogItem,
  { kind: K }
>;

export type CalculatedWeighin = Weighin & { rollingAverage: number };

export type PostDate =
  `${number}-${number}-${number}T${number}:${number}:${number}`;

export interface PostOrder {
  date: PostDate;
  databaseId: number;
}

export type WithPostOrder<T> = T & PostOrder;

export interface Activity {
  sourceId?: string;
  title: string;
  activityType: string;
  distanceMeters?: number;
  movingTimeSeconds?: number;
  startDateLocalIso: string;
  mapSummaryPolyline?: string;
}
