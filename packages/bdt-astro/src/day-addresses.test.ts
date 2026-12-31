import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { urlFor as filmsUrlFor } from "@components/interactions/films";
import { urlFor as podcastsUrlFor } from "@components/interactions/podcasts";

test.each([
  ["films", filmsUrlFor],
  ["podcasts", podcastsUrlFor],
])("the address asked for a day's %s is one the build makes", (_, urlFor) => {
  const page = new URL(`./pages${urlFor("[day]")}.ts`, import.meta.url);

  expect(existsSync(page)).toBe(true);
});
