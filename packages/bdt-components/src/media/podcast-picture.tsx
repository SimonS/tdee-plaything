import type { JSX } from "react";
import type { PodcastSummary } from "@tdee/types/src/bdt";
import { MissingPicture } from "./missing-picture";
import { tint } from "./tint-filters";

interface PodcastPictureProps {
  podcast: Pick<
    PodcastSummary,
    "podcastTitle" | "feedTitle" | "feedImage" | "feedImageSrcSet"
  >;
  sizes: string;
  alt: string;
  className?: string;
}

export const PodcastPicture = ({
  podcast: { podcastTitle, feedTitle, feedImage, feedImageSrcSet },
  sizes,
  alt,
  className,
}: PodcastPictureProps): JSX.Element =>
  feedImage ? (
    <img
      src={feedImage}
      srcSet={feedImageSrcSet}
      sizes={sizes}
      alt={alt}
      className={className}
      style={{ filter: tint("podcasts") }}
    />
  ) : (
    <MissingPicture
      spot="podcasts"
      name={`No artwork for ${feedTitle || podcastTitle}`}
      className={className}
    />
  );
