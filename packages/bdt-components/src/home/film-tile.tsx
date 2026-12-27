import type { JSX } from "react";
import type { Film } from "@tdee/types/src/bdt";
import { FilmPicture } from "../media/film-picture";
import { year } from "../media/media-entry.module.css";
import { Tile, type PlacedLog } from "./tile";
import { TileTitle } from "./tile-title";

export const FilmTile = ({
  film,
  ...placed
}: PlacedLog & { film: Film }): JSX.Element => (
  <Tile
    {...placed}
    section="films"
    type="Watched"
    title={
      <TileTitle
        place={placed.place}
        text={film.filmTitle}
        suffix={<span className={year}>{film.year}</span>}
      />
    }
    picture={<FilmPicture film={film} posterWidth={500} alt="" />}
    shape={0.667}
  />
);
