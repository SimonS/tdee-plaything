import { expect } from "vitest";
import {
  allCustomMatcher,
  type CustomMatcher,
} from "aws-sdk-client-mock-vitest";

expect.extend(allCustomMatcher);

declare module "vitest" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Matchers<R, T> extends CustomMatcher<R, T> {}
}
