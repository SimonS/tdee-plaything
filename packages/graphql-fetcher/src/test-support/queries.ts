import nock from "nock";
import {
  Kind,
  OperationTypeNode,
  parse,
  print,
  type FieldNode,
  type OperationDefinitionNode,
} from "graphql";

export const pageOf = (
  nodeName: string,
  nodes: object[],
  pageInfo = { endCursor: "", hasNextPage: false },
) => ({ [nodeName]: { nodes, pageInfo } });

export const emptyPage = (nodeName: string) => pageOf(nodeName, []);

export const recordQueries = (data: unknown) => {
  const queries: string[] = [];
  nock("https://breakfastdinnertea.co.uk")
    .post("/graphql", (body: { query: string }) => {
      queries.push(body.query);
      return true;
    })
    .reply(200, { data });
  return queries;
};

export const normalised = (query: string) => print(parse(query));

const oneLine = (printed: string) => printed.replace(/\s+/g, " ");

const onlyQuery = (query: string): OperationDefinitionNode => {
  const { definitions } = parse(query);
  const [operation] = definitions;
  if (
    definitions.length !== 1 ||
    operation?.kind !== Kind.OPERATION_DEFINITION ||
    operation.operation !== OperationTypeNode.QUERY
  ) {
    throw new Error(`Expected a single query, got: ${query}`);
  }
  return operation;
};

const onlyField = (operation: OperationDefinitionNode, query: string) => {
  const { selections } = operation.selectionSet;
  const [connection] = selections;
  if (selections.length !== 1 || connection?.kind !== Kind.FIELD) {
    throw new Error(`Expected a single top-level field, got: ${query}`);
  }
  return connection;
};

export const requestedNode = (query: string) => {
  const connection = onlyField(onlyQuery(query), query);
  const nodesField = connection.selectionSet?.selections.find(
    (selection): selection is FieldNode =>
      selection.kind === Kind.FIELD && selection.name.value === "nodes",
  );

  return {
    node: connection.name.value,
    arguments: Object.fromEntries(
      (connection.arguments ?? []).map((argument) => [
        argument.name.value,
        oneLine(print(argument.value)),
      ]),
    ),
    fields: (nodesField?.selectionSet?.selections ?? []).map((field) =>
      oneLine(print(field)),
    ),
  };
};
