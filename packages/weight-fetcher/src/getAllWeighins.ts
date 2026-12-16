import type { Weighin, WithPostOrder } from "@tdee/types/src/bdt";
import getWeighins from "./getWeighins";

const getAllWeighins = async () => {
  let morePages = true;
  let allWeighins: WithPostOrder<Weighin>[] = [];
  let next;

  while (morePages) {
    const { weighins, meta } = await getWeighins(next, "100");
    allWeighins = [...allWeighins, ...weighins];
    morePages = meta.hasNextPage;
    next = meta.endCursor;
  }

  return allWeighins;
};

export default getAllWeighins;
