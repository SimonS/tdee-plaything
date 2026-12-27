import type { JSX } from "react";
import type { Film } from "@tdee/types/src/bdt";
import { FilmPicture } from "../media/film-picture";
import { FilmTitle } from "../media/film-title";
import { Tile, type PlacedLog } from "./tile";
import { titleStyleFor } from "./title-style";

export const FilmTile = ({
  film,
  ...placed
}: PlacedLog & { film: Film }): JSX.Element => (
  <Tile
    {...placed}
    section="films"
    type="Watched"
    title={<FilmTitle film={film} />}
    titleStyle={titleStyleFor(film.filmTitle, placed.place)}
    picture={<FilmPicture film={film} posterWidth={500} alt="" />}
    shape={0.667}
  />
);
