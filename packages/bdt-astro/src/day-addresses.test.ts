import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { dayFileUrl } from "@components/stores/day-entries";

test.each(["films", "podcasts"] as const)(
  "a page makes the file asked for on a day of %s",
  (kind) => {
    const page = `./pages${dayFileUrl(kind, "[day]")}.ts`;

    expect(existsSync(new URL(page, import.meta.url))).toBe(true);
  },
);
