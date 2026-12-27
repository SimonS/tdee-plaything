import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const shellClasses = [".shell", ".site-header"];

const source = readFileSync(
  new URL("../public/style/global.scss", import.meta.url),
  "utf8",
).replace(/\/\*[^]*?\*\/|\/\/.*/g, "");

const selectors = [...source.matchAll(/[^{};]+(?=\{)/g)].map(([selector]) =>
  selector.trim(),
);

test("global.scss selects no classes but the page shell's", () => {
  const componentSelectors = selectors.filter((selector) =>
    (selector.match(/\.[a-z_-][\w-]*/gi) ?? []).some(
      (name) => !shellClasses.includes(name),
    ),
  );

  expect(componentSelectors).toEqual([]);
});
