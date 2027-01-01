import type { Weighin, WithPostOrder } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllWeighins = () =>
  getAllNodes<WithPostOrder<Weighin>>({
    name: "weighins",
    fields: [
      "weighinTime",
      "weight",
      "bodyFatPercentage",
      "date",
      "databaseId",
    ],
  });

export default getAllWeighins;
