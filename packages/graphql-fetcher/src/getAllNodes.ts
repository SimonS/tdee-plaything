import { request, gql } from "graphql-request";
import type { PageInfo } from "@tdee/types/src/bdt";
import graphqlEndpoint from "./endpoint";

type Connection = {
  name: string;
  fields: string[];
  where?: string;
  pageSize?: number;
};

type Page<T> = { nodes: T[]; pageInfo: PageInfo };

const getPage = async <T>(
  { name, fields, where, pageSize = 100 }: Connection,
  after: string,
): Promise<Page<T>> => {
  const filter = where ? `where: ${where},` : "";

  const query = gql`
  {
    ${name}(${filter} first: ${pageSize}, after: "${after}") {
      nodes {
        ${fields.join("\n")}
      }
      pageInfo {
        endCursor
        startCursor
        hasNextPage
        hasPreviousPage
      }
    }
  }
`;

  const data = await request<Record<string, Page<T>>>(graphqlEndpoint, query);
  const page = data[name];
  if (!page) throw new Error(`GraphQL response has no ${name}`);
  return page;
};

const getAllNodes = async <T>(connection: Connection): Promise<T[]> => {
  const all: T[] = [];
  let after = "";
  let morePages = true;

  while (morePages) {
    const { nodes, pageInfo } = await getPage<T>(connection, after);
    all.push(...nodes);
    morePages = pageInfo.hasNextPage;
    after = pageInfo.endCursor;
  }

  return all;
};

export default getAllNodes;
