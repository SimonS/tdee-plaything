import { PluginKind, declareValuePlugin } from "@stryker-mutator/api/plugin";

const IGNORE_REASON = "Log text passed to console is not behaviour.";

const isConsoleCall = (path) =>
  path?.isCallExpression() &&
  path.get("callee").isMemberExpression() &&
  path.get("callee.object").isIdentifier({ name: "console" });

const isPlainReference = (path) =>
  path.isIdentifier() ||
  (path.isMemberExpression() &&
    !path.node.computed &&
    isPlainReference(path.get("object")));

const isLogText = (path) =>
  path.isStringLiteral() ||
  (path.isTemplateLiteral() && path.get("expressions").every(isPlainReference));

const isInertArgument = (path) => isLogText(path) || isPlainReference(path);

const isTextArgument = (path) =>
  path.listKey === "arguments" &&
  isConsoleCall(path.parentPath) &&
  isLogText(path);

const isInertLogStatement = (path) =>
  path.isExpressionStatement() &&
  isConsoleCall(path.get("expression")) &&
  path.get("expression.arguments").every(isInertArgument);

const isInertLogBlock = (path) =>
  path.isBlockStatement() &&
  path.node.body.length > 0 &&
  path.get("body").every(isInertLogStatement);

export const strykerPlugins = [
  declareValuePlugin(PluginKind.Ignore, "console-text", {
    shouldIgnore: (path) =>
      isInertLogBlock(path) || isInertLogStatement(path) || isTextArgument(path)
        ? IGNORE_REASON
        : undefined,
  }),
];
