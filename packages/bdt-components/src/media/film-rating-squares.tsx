import type { JSX } from "react";
import {
  rating as ratingClass,
  square,
} from "./film-rating-squares.module.css";

type Fill = "filled" | "half" | "empty";

const fillFor = (rating: number, position: number): Fill =>
  rating >= position ? "filled" : rating >= position - 0.5 ? "half" : "empty";

export const FilmRatingSquares = ({
  rating,
}: {
  rating: number;
}): JSX.Element | null =>
  rating ? (
    <span
      className={ratingClass}
      role="img"
      aria-label={`Rated ${rating} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((position) => (
        <span
          key={position}
          className={square}
          data-fill={fillFor(rating, position)}
        />
      ))}
    </span>
  ) : null;

export default FilmRatingSquares;
