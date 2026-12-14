import { expect, test, beforeAll, afterAll, vi } from "vitest";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import {
  postExerciseToWordpress,
  type WordPressExercisePayload,
} from "../lambda/strava-processor/index.ts";
import { REQUEST_TIMEOUT_MS } from "../lambda/strava-processor/limits.ts";

const payload: WordPressExercisePayload = {
  title: "Evening Run",
  content: "",
  status: "publish",
  meta: {
    source_platform: "strava",
    source_id: "17954327092",
    activity_type: "Run",
    distance_meters: 5040.2,
    moving_time_seconds: 1956,
    elapsed_time_seconds: 1956,
    total_elevation_gain_meters: 46,
    start_date_local_iso: "2026-04-02T20:30:39Z",
    map_summary_polyline: "",
    _raw_data_json: "{}",
  },
};

const consoleLogSpy = vi.spyOn(console, "log").mockImplementation(() => {});

let silentServer: Server;

beforeAll(async () => {
  silentServer = createServer(() => {});
  await new Promise<void>((resolve) => {
    silentServer.listen(0, "127.0.0.1", resolve);
  });
  const { port } = silentServer.address() as AddressInfo;
  process.env.WORDPRESS_API_BASE_URL = `http://127.0.0.1:${port}/wp-json/wp/v2`;
});

afterAll(async () => {
  delete process.env.WORDPRESS_API_BASE_URL;
  silentServer.closeAllConnections();
  await new Promise((resolve) => {
    silentServer.close(resolve);
  });
  consoleLogSpy.mockRestore();
});

test("a WordPress request that never responds fails at the request timeout", async () => {
  const started = Date.now();

  await expect(postExerciseToWordpress(payload, "token")).rejects.toMatchObject(
    { code: "ECONNABORTED" },
  );

  const elapsed = Date.now() - started;
  expect(elapsed).toBeGreaterThanOrEqual(REQUEST_TIMEOUT_MS - 100);
  expect(elapsed).toBeLessThan(REQUEST_TIMEOUT_MS + 1_000);
}, 30_000);
