import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import nock from "nock";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { main } from "./compare-builds.js";

let folder;
let log;
const site = "https://example.com";

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "compare-builds-"));
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(async () => {
  log.mockRestore();
  nock.cleanAll();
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
      "only in the other build: blog/index.html",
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

test("compares files whose names have no extension", async () => {
  const earlier = await build("earlier", { _redirects: "/a /b" });
  const current = await build("current", { _redirects: "/a /c" });

  expect((await compare(current, earlier)).printed).toEqual([
    "1 of 1 files differ",
    "changed: _redirects",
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
  nock(site)
    .get("/")
    .reply(200, "Home")
    .get("/films/")
    .reply(200, "Old films")
    .get("/now/")
    .reply(404);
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

test("notices a page's changed script when it's given the page", async () => {
  const page = (script) => ({
    "films/index.html": `<script src="/_astro/${script}">`,
    [`_astro/${script}`]: script,
  });
  const earlier = await build("earlier", page("b.T6ZZ98Xw.js"));
  const current = await build("current", page("b.kSoa9WIN.js"));

  expect(await compare(current, earlier, "/films/")).toEqual({
    exitCode: 1,
    printed: ["1 of 1 files differ", "changed: films/index.html"],
  });
});

test("finds a page by its path without the last slash", async () => {
  const earlier = await build("earlier", { "films/index.html": "Old" });
  const current = await build("current", { "films/index.html": "New" });

  expect((await compare(current, earlier, "/films")).printed).toEqual([
    "1 of 1 files differ",
    "changed: films/index.html",
  ]);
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
  nock(site).get("/").reply(503);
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
  await expect(compare(current, join(folder, "gone"), "/")).rejects.toThrow(
    "ENOENT",
  );
  await expect(
    compare(current, await build("odd", { "index.html/x": "" }), "/"),
  ).rejects.toThrow("EISDIR");
});

test.each([
  ["nothing to compare with", []],
  ["a site without paths", [site]],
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
