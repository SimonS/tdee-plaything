import { expect, test } from "vitest";
import { firstPageOf } from "./first-page";

const numbers = (length: number) => Array.from({ length }, (_, i) => i);

test("takes the first ten of a list", () => {
  expect(firstPageOf(numbers(25)).data).toEqual(numbers(10));
});

test.each([
  [9, 1],
  [10, 1],
  [11, 2],
  [25, 3],
])("counts the pages %i entries fill as %i", (entries, lastPage) => {
  expect(firstPageOf(numbers(entries)).lastPage).toBe(lastPage);
});
