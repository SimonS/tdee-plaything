import type { JSX } from "react";
import type { FilmSummary } from "@tdee/types/src/bdt";
import { MissingPicture } from "./missing-picture";
import { tint } from "./tint-filters";

interface FilmPictureProps {
  film: Pick<FilmSummary, "filmTitle" | "meta">;
  posterWidth: 342 | 500;
  alt: string;
  className?: string;
}

export const FilmPicture = ({
  film: { filmTitle, meta },
  posterWidth,
  alt,
  className,
}: FilmPictureProps): JSX.Element =>
  meta.image ? (
    <img
      src={meta.image.replace("/t/p/w154/", `/t/p/w${posterWidth}/`)}
      alt={alt}
      className={className}
      style={{ filter: tint("films") }}
    />
  ) : (
    <MissingPicture
      spot="films"
      name={`No poster for '${filmTitle}'`}
      className={className}
    />
  );
