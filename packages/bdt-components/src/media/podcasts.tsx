import type { JSX } from "react";
import { PodcastEntry } from "./podcast-entry";
import { DaySelection } from "./day-selection";
import { podcasts } from "../stores/podcasts";

export const Podcasts = (): JSX.Element => (
  <DaySelection
    store={podcasts}
    prompt="Click a day or a week to show the podcasts listened to"
    empty="No listens recorded"
    failed="Couldn't load these podcasts. Try again."
    renderEntry={(podcast, i) => (
      // Stryker disable next-line StringLiteral: React key; the list renders the same
      <PodcastEntry key={`podcast-${i}`} podcast={podcast} />
    )}
  />
);

export default Podcasts;
