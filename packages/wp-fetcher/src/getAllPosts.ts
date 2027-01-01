import type { WPPost } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllPosts = () =>
  getAllNodes<WPPost>({
    name: "posts",
    where: "{ orderby: { field: DATE, order: DESC } }",
    pageSize: 20,
    fields: [
      "id",
      "title",
      "slug",
      "date",
      "content",
      "tags { nodes { name slug } }",
      "categories { nodes { name slug } }",
      "postFormats { nodes { slug } }",
    ],
  });

export default getAllPosts;
