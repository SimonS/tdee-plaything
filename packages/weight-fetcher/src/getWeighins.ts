import type { PageInfo, Weighin, WithPostOrder } from "@tdee/types/src/bdt";
import getData from "@tdee/graphql-fetcher/src/getData";

const getWeighins = async (
  after?: string,
  first?: string,
): Promise<{ weighins: WithPostOrder<Weighin>[]; meta: PageInfo }> => {
  const nodeName = "weighins";
  const fields = [
    "weighinTime",
    "weight",
    "bodyFatPercentage",
    "date",
    "databaseId",
  ];

  const { data: weighins, meta } = await getData<WithPostOrder<Weighin>>(
    nodeName,
    fields,
    { after, first: first ?? "10" },
  );

  return {
    weighins,
    meta,
  };
};

export default getWeighins;
