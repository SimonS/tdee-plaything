import type { JSX } from "react";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { EntryText } from "./entry-text";
import { FilmRatingSquares } from "./film-rating-squares";
import { MissingPicture } from "./missing-picture";
import { tint } from "./tint-filters";
import { entry, filmTitle, picture, year } from "./media-entry.module.css";

interface FilmProps {
  film: FilmSummary;
  underDay?: boolean;
}

const gridSizedPoster = (image: string): string =>
  image.replace("/t/p/w154/", "/t/p/w342/");

export const FilmEntry = ({ film, underDay }: FilmProps): JSX.Element => (
  <article className={entry}>
    {film.meta.image ? (
      <img
        src={gridSizedPoster(film.meta.image)}
        alt={`Poster for '${film.filmTitle}'`}
        className={picture}
        style={{ filter: tint("films") }}
      />
    ) : (
      <MissingPicture spot="films" name={`No poster for '${film.filmTitle}'`} />
    )}
    <EntryText
      title={
        <>
          {film.filmTitle} <span className={year}>{film.year}</span>
        </>
      }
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
