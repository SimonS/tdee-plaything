import type { Activity, WithPostOrder } from "@tdee/types/src/bdt";
import getActivities from "./getActivities";

const getAllActivities = async (): Promise<WithPostOrder<Activity>[]> => {
  let morePages = true;
  let allActivities: WithPostOrder<Activity>[] = [];
  let next: string | undefined;

  while (morePages) {
    const { activities, meta } = await getActivities(next, "100");
    allActivities = [...allActivities, ...activities];
    morePages = meta.hasNextPage;
    next = meta.endCursor;
  }

  allActivities.sort(
    (a, b) =>
      new Date(a.startDateLocalIso).getTime() -
      new Date(b.startDateLocalIso).getTime(),
  );

  return allActivities;
};

export default getAllActivities;
