import type { JSX } from "react";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { EntryText } from "./entry-text";
import { FilmPicture } from "./film-picture";
import { FilmRatingSquares } from "./film-rating-squares";
import { FilmTitle } from "./film-title";
import { entry, filmTitle, picture } from "./media-entry.module.css";

interface FilmProps {
  film: FilmSummary;
  underDay?: boolean;
}

export const FilmEntry = ({ film, underDay }: FilmProps): JSX.Element => (
  <article className={entry}>
    <FilmPicture
      film={film}
      posterWidth={342}
      alt={`Poster for '${film.filmTitle}'`}
      className={picture}
    />
    <EntryText
      title={<FilmTitle film={film} />}
      titleStyle={filmTitle}
      spot="films"
      type="Watched"
      date={film.watchedDate}
      underDay={underDay}
    >
      <FilmRatingSquares rating={film.rating} />
      {film.hasReview && (
        <a href={film.reviewLink}>I wrote some thoughts on Letterboxd</a>
      )}
    </EntryText>
  </article>
);
