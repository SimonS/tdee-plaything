import type { APIContext } from "astro";
import { expect, test } from "vitest";
import { GET, dayFilePaths } from "./day-files";

test("gives each day a path named for the day, carrying that day's entries", () => {
  const paths = dayFilePaths([
    { day: "2022-03-06", entries: ["Hello, My Name Is Doris"] },
    { day: "2022-03-07", entries: ["Paddington", "Paddington 2"] },
  ]);

  expect(paths).toEqual([
    {
      params: { day: "2022-03-06" },
      props: { entries: ["Hello, My Name Is Doris"] },
    },
    {
      params: { day: "2022-03-07" },
      props: { entries: ["Paddington", "Paddington 2"] },
    },
  ]);
});

test("serves a day's entries as its JSON", async () => {
  const response = await GET({
    props: { entries: ["Paddington", "Paddington 2"] },
  } as unknown as APIContext);

  expect(response.headers.get("content-type")).toMatch(/^application\/json/);
  expect(await response.json()).toEqual(["Paddington", "Paddington 2"]);
});
