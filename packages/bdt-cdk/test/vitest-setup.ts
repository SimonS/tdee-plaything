import { expect } from "vitest";
import {
  allCustomMatcher,
  type CustomMatcher,
} from "aws-sdk-client-mock-vitest";

expect.extend(allCustomMatcher);

declare module "vitest" {
  interface Matchers<R, T> extends CustomMatcher<R, T> {}
}
