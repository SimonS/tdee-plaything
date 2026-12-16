import type {
  Film,
  Podcast,
  Weighin,
  WithPostOrder,
} from "@tdee/types/src/bdt";
import { newestPostFirst, withoutPostOrder } from "./postOrder";

type LifelogEntry = Weighin | Film | Podcast;

const lifelogOf = (
  weighins: WithPostOrder<Weighin>[],
  films: WithPostOrder<Film>[],
  podcasts: WithPostOrder<Podcast>[],
): LifelogEntry[] =>
  [...weighins, ...films, ...podcasts]
    .sort(newestPostFirst)
    .map((entry) => withoutPostOrder<LifelogEntry>(entry));

export default lifelogOf;
