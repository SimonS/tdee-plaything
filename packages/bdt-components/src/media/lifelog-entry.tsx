import type { JSX } from "react";
import type { Film, LifelogEntry, Podcast, Weighin } from "@tdee/types/src/bdt";
import { summariseFilm } from "@tdee/data-wranglers/src/summaries";
import { FilmEntry } from "./film-entry";
import { PodcastEntry } from "./podcast-entry";
import { WeighinEntry } from "./weighin-entry";

interface LifeLogProps {
  entry: LifelogEntry;
}

const isPodcast = (entry: LifelogEntry): entry is Podcast =>
  (entry as Podcast).episodeURL !== undefined;

const isFilm = (entry: LifelogEntry): entry is Film =>
  (entry as Film).watchedDate !== undefined;

const isWeighin = (entry: LifelogEntry): entry is Weighin =>
  (entry as Weighin).weighinTime !== undefined;

export const LifeLogEntry = ({ entry }: LifeLogProps): JSX.Element => {
  if (isFilm(entry)) return <FilmEntry film={summariseFilm(entry)} underDay />;
  if (isPodcast(entry)) return <PodcastEntry podcast={entry} underDay />;
  if (isWeighin(entry)) return <WeighinEntry weighin={entry} />;
  throw new Error(`Unrecognised lifelog entry type`);
};
