import type { Activity, WithPostOrder } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllActivities = () =>
  getAllNodes<WithPostOrder<Activity>>({
    name: "exercises",
    where: "{ orderby: { field: START_DATE_LOCAL_ISO, order: DESC } }",
    fields: [
      "sourceId",
      "title",
      "activityType",
      "distanceMeters",
      "movingTimeSeconds",
      "startDateLocalIso",
      "mapSummaryPolyline",
      "date",
      "databaseId",
    ],
  });

export default getAllActivities;
