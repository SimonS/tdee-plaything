import type { WPPage } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllWordPressPages = () =>
  getAllNodes<WPPage>({
    name: "pages",
    where: '{ playground: "true" }',
    fields: ["id", "title", "content", "slug"],
  });

export default getAllWordPressPages;
