import type { JSX } from "react";
import { Credits } from "../credits/credits";
import { PublishedDate } from "../dates/published-date";
import { FilmSummary } from "@tdee/types/src/bdt";

interface FilmProps {
  film: FilmSummary;
}

export const FilmEntry = ({ film }: FilmProps): JSX.Element => {
  return (
    <article className="sidebar right">
      <div>
        <div>
          <div className="h-entry stack compressed">
            <header>
              <h2>
                {film.filmTitle} ({film.year})
              </h2>
            </header>
            <Credits
              items={[
                "Watched",
                <PublishedDate key="date" date={film.watchedDate} />,
                film.rating ? `Rated ${film.rating}/5` : undefined,
              ]}
            />
            {film.hasReview && (
              <a href={film.reviewLink}>I wrote some thoughts on Letterboxd</a>
            )}
          </div>
        </div>
        <div style={{ maxWidth: "154px" }}>
          <img
            src={film.meta.image}
            alt={`Poster for '${film.filmTitle}'`}
            className="poster-image"
          />
        </div>
      </div>
    </article>
  );
};
