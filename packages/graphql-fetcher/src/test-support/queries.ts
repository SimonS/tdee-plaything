import nock from "nock";
import {
  Kind,
  parse,
  print,
  type FieldNode,
  type OperationDefinitionNode,
} from "graphql";

export const emptyPage = (nodeName: string) => ({
  [nodeName]: {
    nodes: [],
    pageInfo: {
      endCursor: "",
      startCursor: "",
      hasNextPage: false,
      hasPreviousPage: false,
    },
  },
});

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

export const requestedNode = (query: string) => {
  const [operation] = parse(query).definitions as OperationDefinitionNode[];
  const [node] = operation!.selectionSet.selections as FieldNode[];
  const nodes = node!.selectionSet?.selections.find(
    (selection): selection is FieldNode =>
      selection.kind === Kind.FIELD && selection.name.value === "nodes",
  );

  return {
    node: node!.name.value,
    arguments: Object.fromEntries(
      (node!.arguments ?? []).map((argument) => [
        argument.name.value,
        oneLine(print(argument.value)),
      ]),
    ),
    fields: (nodes?.selectionSet?.selections ?? []).map((field) =>
      oneLine(print(field)),
    ),
  };
};
