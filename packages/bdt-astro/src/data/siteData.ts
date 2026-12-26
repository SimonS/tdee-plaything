import getAllActivities from "@activity-fetcher/getAllActivities.ts";
import getAllFilms from "@film-fetcher/getAllFilms.ts";
import lifelogOf from "@data-wranglers/lifelog.ts";
import getAllPodcasts from "@podcast-fetcher/getAllPodcasts.ts";
import chartWeighins from "@weight-fetcher/chartWeighins.ts";
import getAllWeighins from "@weight-fetcher/getAllWeighins.ts";
import getAllPosts from "@wp-fetcher/getAllPosts.ts";
import getAllWordPressPages from "@wp-fetcher/getAllWordPressPages.ts";

const fetchSiteData = async () => {
  const [weighins, films, podcasts, activities, posts, wordPressPages] =
    await Promise.all([
      getAllWeighins(),
      getAllFilms(),
      getAllPodcasts(),
      getAllActivities(),
      getAllPosts(),
      getAllWordPressPages(),
    ]);

  return {
    weighins: chartWeighins(weighins),
    films,
    podcasts,
    activities,
    posts,
    wordPressPages,
    lifelog: lifelogOf(weighins, films, podcasts, activities),
  };
};

let fetched: ReturnType<typeof fetchSiteData> | undefined;

const siteData = () => (fetched ??= fetchSiteData());

export default siteData;
