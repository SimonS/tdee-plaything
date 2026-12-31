import type { JSX } from "react";
import type { LifelogItem } from "@tdee/types/src/bdt";
import {
  summariseFilm,
  summarisePodcast,
} from "@tdee/data-wranglers/src/summaries";
import { FilmEntry } from "./film-entry";
import { LoggedActivity } from "./logged-activity";
import { PodcastEntry } from "./podcast-entry";
import { WeighinEntry } from "./weighin-entry";

interface LifeLogProps {
  item: LifelogItem;
}

export const LifeLogEntry = ({ item }: LifeLogProps): JSX.Element => {
  switch (item.kind) {
    case "film":
      return <FilmEntry film={summariseFilm(item)} underDay />;
    case "podcast":
      return <PodcastEntry podcast={summarisePodcast(item)} underDay />;
    case "weighin":
      return <WeighinEntry weighin={item.entry} />;
    case "activity":
      return <LoggedActivity activity={item.entry} />;
  }
};
