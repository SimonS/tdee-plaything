import getData from "@tdee/graphql-fetcher/src/getData";
import type { PageInfo, WPPost } from "@tdee/types/src/bdt";

const whereClause = "{orderby: {field: DATE, order: DESC}}";
const fields = [
  "id",
  "title",
  "slug",
  "date",
  "content",
  "tags { nodes { name slug } }",
  "categories { nodes { name slug } }",
  "postFormats { nodes { slug } }",
];

const getPosts = async (
  after?: string,
  first?: string,
): Promise<{ posts: WPPost[]; meta: PageInfo }> => {
  const { data: posts, meta } = await getData<WPPost>("posts", fields, {
    after,
    where: whereClause,
    first: first ?? "10",
  });

  return { posts, meta };
};

export default getPosts;
