import type { WPPost } from "@tdee/types/src/bdt";
import getAllNodes from "@tdee/graphql-fetcher/src/getAllNodes";

const getAllPosts = () =>
  getAllNodes<WPPost>({
    name: "posts",
    where: "{ orderby: { field: DATE, order: DESC } }",
    pageSize: 10,
    fields: [
      "title",
      "slug",
      "date",
      "content",
      "tags(first: 50) { nodes { name slug } }",
      "categories { nodes { name slug } }",
      "postFormats { nodes { slug } }",
      "isSticky",
    ],
  });

export default getAllPosts;
