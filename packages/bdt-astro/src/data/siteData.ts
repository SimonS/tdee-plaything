import getAllActivities from "@activity-fetcher/getAllActivities.ts";
import getAllFilms from "@film-fetcher/getAllFilms.ts";
import lifelogOf, { ofKind } from "@data-wranglers/lifelog.ts";
import writingOf from "@data-wranglers/writing.ts";
import getAllPodcasts from "@podcast-fetcher/getAllPodcasts.ts";
import chartWeighins from "@weight-fetcher/chartWeighins.ts";
import getAllWeighins from "@weight-fetcher/getAllWeighins.ts";
import getAllPosts from "@wp-fetcher/getAllPosts.ts";
import getAllWordPressPages from "@wp-fetcher/getAllWordPressPages.ts";
import { ARTWORK_DIR, withLocalArtwork } from "./artwork";
import { POST_IMAGES_DIR, withLocalImages } from "./post-images";

const fetchSiteData = async () => {
  const [weighins, films, artwork, activities, illustrated, wordPressPages] =
    await Promise.all([
      getAllWeighins(),
      getAllFilms(),
      getAllPodcasts().then((all) => withLocalArtwork(all, ARTWORK_DIR)),
      getAllActivities(),
      getAllPosts().then((all) => withLocalImages(all, POST_IMAGES_DIR)),
      getAllWordPressPages(),
    ]);

  const lifelog = lifelogOf(weighins, films, artwork.podcasts, activities);

  return {
    weighins: chartWeighins(weighins),
    films: ofKind(lifelog, "film"),
    podcasts: ofKind(lifelog, "podcast"),
    artworkFiles: artwork.files,
    activities: ofKind(lifelog, "activity"),
    writing: writingOf(illustrated.posts),
    postImageFiles: illustrated.files,
    wordPressPages,
    lifelog,
  };
};

let fetched: ReturnType<typeof fetchSiteData> | undefined;

const siteData = () => (fetched ??= fetchSiteData());

export default siteData;
