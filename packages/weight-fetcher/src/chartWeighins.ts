import type {
  CalculatedWeighin,
  Weighin,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import { withoutPostOrder } from "@tdee/data-wranglers/src/postOrder";
import rollingAverages from "./rollingAverages";

const chartWeighins = (
  weighins: WithPostOrder<Weighin>[],
): CalculatedWeighin[] =>
  rollingAverages(
    weighins
      .filter(({ weighinTime }) => weighinTime)
      .map((weighin) => withoutPostOrder<Weighin>(weighin))
      .sort(
        (a, b) =>
          new Date(a.weighinTime).getTime() - new Date(b.weighinTime).getTime(),
      ),
  );

export default chartWeighins;
