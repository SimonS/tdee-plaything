import type { PageInfo, Activity, WithPostOrder } from "@tdee/types/src/bdt";
import getData from "@tdee/graphql-fetcher/src/getData";

export const whereClause =
  "{orderby: {field: START_DATE_LOCAL_ISO, order: DESC}}";

const getActivities = async (
  after?: string,
  first?: string,
): Promise<{ activities: WithPostOrder<Activity>[]; meta: PageInfo }> => {
  const nodeName = "exercises";
  const fields = [
    "sourceId",
    "title",
    "activityType",
    "distanceMeters",
    "movingTimeSeconds",
    "startDateLocalIso",
    "mapSummaryPolyline",
    "date",
    "databaseId",
  ];

  const { data: activities, meta } = await getData<WithPostOrder<Activity>>(
    nodeName,
    fields,
    { after, where: whereClause, first: first ?? "10" },
  );

  return { activities, meta };
};

export default getActivities;
