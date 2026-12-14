import { expect } from "vitest";
import {
  allCustomMatcher,
  type CustomMatcher,
} from "aws-sdk-client-mock-vitest";

expect.extend(allCustomMatcher);

declare module "vitest" {
  // oxlint-disable-next-line typescript/no-empty-object-type
  interface Matchers<R, T> extends CustomMatcher<R, T> {}
}
