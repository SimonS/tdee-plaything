import type { APIContext } from "astro";
import { afterEach, expect, test, vi } from "vitest";
import { GET } from "./build-commit";

afterEach(() => vi.unstubAllEnvs());

const served = async () => (await GET({} as APIContext)).json();

test("names the commit the site was built from", async () => {
  vi.stubEnv("COMMIT_REF", "abc1234");

  expect(await served()).toEqual({ commit: "abc1234" });
});

test("names no commit for a build that wasn't given one", async () => {
  vi.stubEnv("COMMIT_REF", undefined);

  expect(await served()).toEqual({ commit: null });
});
