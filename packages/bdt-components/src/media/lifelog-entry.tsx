import type { JSX } from "react";
import type { LifelogEntry } from "@tdee/types/src/bdt";
import {
  isActivity,
  isFilm,
  isPodcast,
  isWeighin,
} from "@tdee/data-wranglers/src/entry-kinds";
import { summariseFilm } from "@tdee/data-wranglers/src/summaries";
import { FilmEntry } from "./film-entry";
import { LoggedActivity } from "./logged-activity";
import { PodcastEntry } from "./podcast-entry";
import { WeighinEntry } from "./weighin-entry";

interface LifeLogProps {
  entry: LifelogEntry;
}

export const LifeLogEntry = ({ entry }: LifeLogProps): JSX.Element => {
  if (isFilm(entry)) return <FilmEntry film={summariseFilm(entry)} underDay />;
  if (isPodcast(entry)) return <PodcastEntry podcast={entry} underDay />;
  if (isWeighin(entry)) return <WeighinEntry weighin={entry} />;
  if (isActivity(entry)) return <LoggedActivity activity={entry} />;
  throw new Error(`Unrecognised lifelog entry type`);
};
