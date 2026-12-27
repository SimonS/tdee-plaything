import type { JSX } from "react";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { year } from "./media-entry.module.css";

interface FilmTitleProps {
  film: Pick<FilmSummary, "filmTitle" | "year">;
}

export const FilmTitle = ({ film }: FilmTitleProps): JSX.Element => (
  <>
    {film.filmTitle} <span className={year}>{film.year}</span>
  </>
);
