import type { JSX } from "react";
import { FilmEntry } from "./film-entry";
import { DaySelection } from "./day-selection";
import { films } from "../stores/films";

export const Films = (): JSX.Element => (
  <DaySelection
    store={films}
    prompt="Click a date to show films watched that day"
    empty="No films watched"
    failed="Couldn't load this day's films. Try again."
    // Stryker disable next-line StringLiteral: React key; the list renders the same
    renderEntry={(film, i) => <FilmEntry key={`film-${i}`} film={film} />}
  />
);

export default Films;
