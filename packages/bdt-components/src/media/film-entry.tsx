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
  underDay?: boolean;
}

const gridSizedPoster = (image: string): string =>
  image.replace("/t/p/w154/", "/t/p/w342/");

export const FilmEntry = ({ film, underDay }: FilmProps): JSX.Element => {
  const Title = underDay ? "h3" : "h2";
  return (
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
        <Title className={filmTitle}>
          {film.filmTitle} <span className={year}>{film.year}</span>
        </Title>
        <Credits
          spot={underDay && "films"}
          items={["Watched", !underDay && dateCredit(film.watchedDate)]}
        />
        <FilmRatingSquares rating={film.rating} />
        {film.hasReview && (
          <a href={film.reviewLink}>I wrote some thoughts on Letterboxd</a>
        )}
      </div>
    </article>
  );
};
