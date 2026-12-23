import { PluginKind, declareValuePlugin } from "@stryker-mutator/api/plugin";

const REASON = "Log text passed to console is not behaviour.";

const isConsoleCall = (path) =>
  path?.isCallExpression() &&
  path.get("callee").isMemberExpression() &&
  path.get("callee.object").isIdentifier({ name: "console" });

// Ignoring a node ignores everything inside it, so text and statements only
// qualify when they hold nothing else Stryker would mutate.
const isPlainReference = (path) =>
  path.isIdentifier() ||
  (path.isMemberExpression() &&
    !path.node.computed &&
    isPlainReference(path.get("object")));

const isLogText = (path) =>
  path.isStringLiteral() ||
  (path.isTemplateLiteral() && path.get("expressions").every(isPlainReference));

const isTextArgument = (path) =>
  path.listKey === "arguments" &&
  isConsoleCall(path.parentPath) &&
  isLogText(path);

// Stryker offers to delete a call statement only when nothing else in it is
// mutated, so once its text is ignored, a log of text and plain values would
// be offered for deletion instead.
const isPlainLogStatement = (path) =>
  path.isExpressionStatement() &&
  isConsoleCall(path.get("expression")) &&
  path
    .get("expression.arguments")
    .every((argument) => isLogText(argument) || isPlainReference(argument));

export const strykerPlugins = [
  declareValuePlugin(PluginKind.Ignore, "console-text", {
    shouldIgnore: (path) =>
      isPlainLogStatement(path) || isTextArgument(path) ? REASON : undefined,
  }),
];
