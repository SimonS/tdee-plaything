import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { FilmRatingSquares } from "./film-rating-squares";
import { tint } from "./tint-filters";
import {
  entry,
  filmTitle,
  picture,
  text,
  year,
} from "./media-entry.module.css";

interface FilmProps {
  film: FilmSummary;
}

const gridSizedPoster = (image: string): string =>
  image.replace("/t/p/w154/", "/t/p/w342/");

export const FilmEntry = ({ film }: FilmProps): JSX.Element => (
  <article className={entry}>
    {film.meta.image && (
      <img
        src={gridSizedPoster(film.meta.image)}
        alt={`Poster for '${film.filmTitle}'`}
        className={picture}
        style={{ filter: tint("films") }}
      />
    )}
    <div
      // Stryker disable next-line StringLiteral: visual only
      className={`h-entry ${text}`}
    >
      <h2 className={filmTitle}>
        {film.filmTitle} <span className={year}>{film.year}</span>
      </h2>
      <Credits items={["Watched", dateCredit(film.watchedDate)]} />
      <FilmRatingSquares rating={film.rating} />
      {film.hasReview && (
        <a href={film.reviewLink}>I wrote some thoughts on Letterboxd</a>
      )}
    </div>
  </article>
);
