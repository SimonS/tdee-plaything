import { request, gql } from "graphql-request";
import type { PageInfo } from "@tdee/types/src/bdt";
import graphqlEndpoint from "./endpoint";

const getData = async <T>(
  nodeName: string,
  fields: string[],
  {
    after,
    where: whereClause,
    first,
  }: { after?: string; where?: string; first?: string } = {},
): Promise<{ data: T[]; meta: PageInfo }> => {
  const where = whereClause ? `where: ${whereClause},` : "";

  const query = gql`
  {
    ${nodeName}(${where} first: ${first ?? "10"}, after: "${
      after ? after : ""
    }") {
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

  const { data, meta } = await request(graphqlEndpoint, query).then(
    (data: { [nodeName: string]: { nodes: T[]; pageInfo: PageInfo } }) => {
      return { data: data[nodeName].nodes, meta: data[nodeName].pageInfo };
    },
  );

  return {
    data,
    meta,
  };
};

export default getData;
