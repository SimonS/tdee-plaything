import type {
  CalculatedWeighin,
  Weighin,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import { withoutPostOrder } from "@tdee/data-wranglers/src/postOrder";
import calculateTrends from "./calculateTrends";

const chartWeighins = (
  weighins: WithPostOrder<Weighin>[],
): CalculatedWeighin[] =>
  calculateTrends(
    weighins
      .filter(({ weighinTime }) => weighinTime)
      .map((weighin) => withoutPostOrder<Weighin>(weighin))
      .sort(
        (a, b) =>
          new Date(a.weighinTime).getTime() - new Date(b.weighinTime).getTime(),
      ),
  );

export default chartWeighins;
