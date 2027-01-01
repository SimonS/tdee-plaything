import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { main } from "./compare-builds.js";

let folder;
let log;
const servers = [];

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "compare-builds-"));
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(async () => {
  log.mockRestore();
  await Promise.all(
    servers.splice(0).map((s) => new Promise((done) => s.close(done))),
  );
  await rm(folder, { recursive: true });
});

const build = async (name, files) => {
  for (const [file, content] of Object.entries(files)) {
    const path = join(folder, name, file);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  return join(folder, name);
};

const serve = async (pages) => {
  const server = createServer((request, response) => {
    const { status = 200, body = "" } = pages[request.url] ?? { status: 404 };
    response.writeHead(status).end(body);
  });
  servers.push(server);
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return `http://127.0.0.1:${server.address().port}`;
};

const compare = async (current, ...args) => {
  await main(args, current);
  const { exitCode } = process;
  process.exitCode = undefined;
  return { exitCode, printed: log.mock.calls.splice(0).map(([line]) => line) };
};

test("passes when every file is the same", async () => {
  const files = { "index.html": "Home", "films/index.html": "Films" };
  const earlier = await build("earlier", files);
  const current = await build("current", files);

  expect(await compare(current, earlier)).toEqual({
    exitCode: 0,
    printed: ["0 of 2 files differ"],
  });
});

test("fails and lists the files that changed, came or went, in order", async () => {
  const earlier = await build("earlier", {
    "index.html": "Home",
    "now/index.html": "Reading",
    "blog/index.html": "Blog",
  });
  const current = await build("current", {
    "index.html": "Home",
    "now/index.html": "Running",
    "films/index.html": "Films",
  });

  expect(await compare(current, earlier)).toEqual({
    exitCode: 1,
    printed: [
      "3 of 4 files differ",
      "only in the earlier build: blog/index.html",
      "only in this build: films/index.html",
      "changed: now/index.html",
    ],
  });
});

test("tells line endings apart, and bytes that aren't text", async () => {
  const earlier = await build("earlier", {
    "index.html": "a\r\nb",
    "cover.avif": Buffer.from([0xff]),
  });
  const current = await build("current", {
    "index.html": "a\nb",
    "cover.avif": Buffer.from([0xfe]),
  });

  expect((await compare(current, earlier)).printed).toEqual([
    "2 of 2 files differ",
    "changed: cover.avif",
    "changed: index.html",
  ]);
});

test("ignores the hashes in the names of scripts and stylesheets", async () => {
  const earlier = await build("earlier", {
    "index.html":
      '<link href="/_astro/a.DdLqNDMc.css"><script src="/_astro/b.T6ZZ98Xw.js">',
    "_astro/a.DdLqNDMc.css": "p{}",
    "_astro/b.T6ZZ98Xw.js": 'import"./c.BtYp-JzN.js"',
  });
  const current = await build("current", {
    "index.html":
      '<link href="/_astro/a.B5hYAifM.css"><script src="/_astro/b.kSoa9WIN.js">',
    "_astro/a.B5hYAifM.css": "p{}",
    "_astro/b.kSoa9WIN.js": 'import"./c.feAjg7Rh.js"',
  });

  expect(await compare(current, earlier)).toEqual({
    exitCode: 0,
    printed: ["0 of 3 files differ"],
  });
});

test("compares every script whose name differs only by its hash", async () => {
  const earlier = await build("earlier", {
    "_astro/index.AAAAAAAA.js": "one",
    "_astro/index.BBBBBBBB.js": "two",
  });
  const swapped = await build("swapped", {
    "_astro/index.AAAAAAAA.js": "two",
    "_astro/index.BBBBBBBB.js": "one",
  });
  const changed = await build("changed", {
    "_astro/index.AAAAAAAA.js": "one",
    "_astro/index.BBBBBBBB.js": "three",
  });

  expect((await compare(swapped, earlier)).exitCode).toBe(0);
  expect((await compare(earlier, swapped)).exitCode).toBe(0);
  expect((await compare(changed, earlier)).printed).toEqual([
    "1 of 1 files differ",
    "changed: _astro/index.js",
  ]);
});

test("compares only the paths it's given", async () => {
  const earlier = await build("earlier", {
    "index.html": "Old",
    "films/index.html": "Films",
    "films/day/2022-03-06.json": "[]",
  });
  const current = await build("current", {
    "index.html": "New",
    "films/index.html": "Films",
    "films/day/2022-03-06.json": "[1]",
  });

  expect(
    await compare(current, earlier, "/films/", "/films/day/2022-03-06.json"),
  ).toEqual({
    exitCode: 1,
    printed: ["1 of 2 files differ", "changed: films/day/2022-03-06.json"],
  });
});

test("compares paths with a site", async () => {
  const site = await serve({
    "/": { body: "Home" },
    "/films/": { body: "Old films" },
  });
  const current = await build("current", {
    "index.html": "Home",
    "films/index.html": "Films",
    "now/index.html": "Now",
  });

  expect(await compare(current, site, "/", "/films/", "/now/")).toEqual({
    exitCode: 1,
    printed: [
      "2 of 3 files differ",
      "changed: films/index.html",
      "only in this build: now/index.html",
    ],
  });
});

test("finds a script by its path, hash and all", async () => {
  const files = { "_astro/b.T6ZZ98Xw.js": "b" };
  const earlier = await build("earlier", files);
  const current = await build("current", files);

  expect(await compare(current, earlier, "/_astro/b.T6ZZ98Xw.js")).toEqual({
    exitCode: 0,
    printed: ["0 of 1 files differ"],
  });
});

test("fails on a path that's in neither build", async () => {
  const earlier = await build("earlier", { "index.html": "Home" });
  const current = await build("current", { "index.html": "Home" });

  expect(await compare(current, earlier, "/flims/")).toEqual({
    exitCode: 1,
    printed: ["1 of 1 files differ", "in neither build: flims/index.html"],
  });
});

test("stops when the site can't serve a page", async () => {
  const site = await serve({ "/": { status: 503 } });
  const current = await build("current", { "index.html": "Home" });

  await expect(compare(current, site, "/")).rejects.toThrow(
    `${site}/ answered 503`,
  );
});

test("stops when a folder can't be read", async () => {
  const current = await build("current", { "index.html": "Home" });

  await expect(compare(current, join(folder, "gone"))).rejects.toThrow(
    "ENOENT",
  );
  await expect(
    compare(current, await build("odd", { "index.html/x": "" }), "/"),
  ).rejects.toThrow("EISDIR");
});

test.each([
  ["nothing to compare with", []],
  ["a site without paths", ["https://example.com"]],
  ["a path that doesn't start with a slash", ["earlier", "films/"]],
])("explains its use when given %s", async (_, args) => {
  const { exitCode, printed } = await compare(folder, ...args);

  expect(exitCode).toBe(1);
  expect(printed).toEqual([expect.stringMatching(/^Usage: /)]);
});

test("compares the built site when run as a command", async () => {
  await build("packages/bdt-astro/dist", { "index.html": "New" });
  const earlier = await build("earlier", { "index.html": "Old" });

  const { status, stdout } = spawnSync(
    process.execPath,
    [join(import.meta.dirname, "compare-builds.js"), earlier],
    { cwd: folder, encoding: "utf8" },
  );

  expect(stdout).toBe("1 of 1 files differ\nchanged: index.html\n");
  expect(status).toBe(1);
});
