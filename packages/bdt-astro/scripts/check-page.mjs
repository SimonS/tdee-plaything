// Checks how pages of the built site render, in headless Chrome.
// Usage, after `pnpm deploy-all`: pnpm check-page <path>... [options]
//   pnpm check-page /films/ /podcasts/ /weight/
//   pnpm check-page /films/ --click "Week 11: 1 film"
//   --click <name>       click the button with this name; repeat for more, clicked in turn
//   --widths <px,px>     default 320,390,1280
//   --site <where>       check a deploy preview or the live site (a URL), or another build (a folder)
//   --missing            expect every path to be a 404
//   --compare <where>    report where the pictures differ from an earlier build's, by URL or folder.
//                        Copy packages/bdt-astro/dist before a change to keep a build to compare with;
//                        each build fetches its content, so new content is a difference too
//   --element <selector> picture only the first match, at three times the size
//   --still <selector>   report the first match moving when each button is clicked
// Prints the path of each picture it saves, full-page unless --element is given.
// The toolbar Netlify adds to a deploy preview is left out.
// Known limits: --still misses a move that starts more than a second after the click, and --compare
// misses content that arrives after the page's requests end, appears on scrolling, or is out of sight
// in a scrolling box.
// Exits 1 on sideways scroll, an uncaught error, a console error, a status other than the one
// expected, a missing button or element, a picture whose SVG filter is missing or on the page twice,
// a difference, or a move. Playwright's own `screenshot` command does no clicks or checks, and its
// test runner takes pages and clicks from test files, not a command line. Needs Google Chrome.
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { preview } from "astro";
import { chromium } from "playwright-core";
import { comparePictures } from "./compare-pictures.mjs";

const netlifyToolbar = "**/.netlify/scripts/cdp";

const usage =
  "Usage: pnpm check-page <path>... [--click <button name>]... [--widths <px,px>] [--site <url or folder>]\n" +
  "         [--missing] [--compare <url or folder>] [--element <selector>] [--still <selector>]";

const readArguments = () => {
  const { values, positionals: paths } = parseArgs({
    allowPositionals: true,
    options: {
      click: { type: "string", multiple: true, default: [] },
      widths: { type: "string", default: "320,390,1280" },
      site: { type: "string" },
      missing: { type: "boolean", default: false },
      compare: { type: "string" },
      element: { type: "string" },
      still: { type: "string" },
    },
  });
  const widths = values.widths.split(",").map(Number);
  if (paths.length === 0) throw new Error("Name at least one path");
  for (const path of paths)
    if (!path.startsWith("/")) throw new Error(`"${path}" isn't a path`);
  if (!widths.every((width) => Number.isInteger(width) && width > 0))
    throw new Error(`"${values.widths}" isn't a list of widths`);
  if (values.still && values.click.length === 0)
    throw new Error("--still needs a button to --click");
  return { ...values, paths, widths };
};

const openSite = async (where) => {
  if (/^https?:/.test(where))
    return { origin: where, close: () => Promise.resolve() };
  const server = await preview({
    root: fileURLToPath(new URL("..", import.meta.url)),
    ...(where && { outDir: resolve(where) }),
    logLevel: "error",
  });
  return {
    origin: `http://localhost:${server.port}`,
    close: () => server.stop(),
  };
};

const watchRequests = (page) => {
  const pending = new Set();
  let quietSince = Date.now();
  page.on("request", (request) => pending.add(request));
  const finish = (request) => {
    pending.delete(request);
    quietSince = Date.now();
  };
  page.on("requestfinished", finish);
  page.on("requestfailed", finish);

  return async () => {
    const deadline = Date.now() + 15_000;
    quietSince = Date.now();
    while (pending.size > 0 || Date.now() - quietSince < 500) {
      if (Date.now() > deadline) throw new Error("still loading after 15s");
      await page.waitForTimeout(50);
    }
  };
};

const watchErrors = (page, { url, missing }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    const expected = missing && message.location().url === url;
    if (message.type() === "error" && !expected) errors.push(message.text());
  });
  return errors;
};

const firstLine = (error) => error.message.split("\n")[0];

const loadLazyPictures = (page) =>
  page.evaluate(() => {
    for (const picture of document.querySelectorAll("[loading=lazy]"))
      picture.loading = "eager";
  });

const statusProblem = (response, { url, missing }) => {
  const asExpected = missing ? response.status() === 404 : response.ok();
  if (asExpected) return [];
  const wanted = missing ? ", not 404" : "";
  return [`${url} returned ${response.status()}${wanted}`];
};

const restingPosition = async (page, selector) => {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const deadline = Date.now() + 5000;
  let resting;
  let since;
  do {
    const box = await page
      .locator(selector)
      .first()
      .boundingBox()
      .catch(() => null);
    if (!box) throw new Error(`couldn't find "${selector}" on the page`);
    if (box.x !== resting?.x || box.y !== resting?.y) {
      resting = box;
      since = Date.now();
    }
    if (Date.now() > deadline)
      throw new Error(`"${selector}" is still moving after 5s`);
    await page.waitForTimeout(50);
  } while (Date.now() - since < 500);
  return resting;
};

const moveBetween = (before, after) =>
  [
    [after.y - before.y, "down", "up"],
    [after.x - before.x, "right", "left"],
  ]
    .filter(([distance]) => Math.abs(distance) >= 0.5)
    .map(
      ([distance, forwards, backwards]) =>
        `${Math.abs(Math.round(distance))}px ${distance > 0 ? forwards : backwards}`,
    )
    .join(" and ");

const visit = async (page, { url, missing, click, still }) => {
  const settled = watchRequests(page);
  const problems = [];
  try {
    const response = await page.goto(url);
    problems.push(...statusProblem(response, { url, missing }));
    await loadLazyPictures(page);
    await settled();
    let before = still && (await restingPosition(page, still));
    for (const name of click) {
      await page
        .getByRole("button", { name, exact: true })
        .first()
        .click()
        .catch(() => problems.push(`couldn't click a button named "${name}"`));
      await settled();
      if (!still) continue;
      const after = await restingPosition(page, still);
      const move = moveBetween(before, after);
      if (move) problems.push(`"${name}" moves "${still}" ${move}`);
      before = after;
    }
  } catch (error) {
    problems.push(firstLine(error));
  }
  return problems;
};

const filterProblems = async (page) => {
  const filters = await page.evaluate(() => {
    const used = [...document.querySelectorAll("[filter], [style*=filter]")]
      .map((el) => el.getAttribute("filter") ?? el.style.filter)
      .flatMap((filter) => filter.match(/(?<=url\("?#)[\w-]+/) ?? []);
    return [...new Set(used)].map((id) => ({
      id,
      count: document.querySelectorAll(`filter[id="${id}"]`).length,
    }));
  });
  return filters
    .filter(({ count }) => count !== 1)
    .map(({ id, count }) => `has ${count} filters named "${id}"`);
};

const overflowProblem = async (page) => {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  return overflow > 0 ? [`scrolls sideways by ${overflow}px`] : [];
};

const takePicture = async (page, element) => {
  await page.mouse.move(-1, -1);
  if (!element)
    return {
      picture: await page.screenshot({
        animations: "disabled",
        fullPage: true,
      }),
      problems: [],
    };
  try {
    const picture = await page
      .locator(element)
      .first()
      .screenshot({ animations: "disabled" });
    return { picture, problems: [] };
  } catch {
    return { problems: [`couldn't take a picture of "${element}"`] };
  }
};

const openPage = async (browser, { width, element }) => {
  const page = await browser.newPage({
    viewport: { width, height: 844 },
    deviceScaleFactor: element ? 3 : 1,
  });
  page.setDefaultTimeout(5000);
  await page.route(netlifyToolbar, (route) =>
    route.fulfill({ contentType: "text/javascript", body: "" }),
  );
  return page;
};

const inspect = async (page) => [
  ...(await filterProblems(page)),
  ...(await overflowProblem(page)),
];

const picturePage = async (browser, { origin }, { path, ...job }) => {
  const url = new URL(path, origin).href;
  const page = await openPage(browser, job);
  const errors = watchErrors(page, { ...job, url });
  const visitProblems = await visit(page, { ...job, url });
  const faults = [...errors, ...(await inspect(page))];
  const { picture, problems } = await takePicture(page, job.element);
  await page.close();
  return { picture, problems: [...visitProblems, ...problems], faults };
};

const differences = async (before, after, file) => {
  const bands = await comparePictures(before, after, `${file}-diff.png`);
  if (bands.length === 0) return [];
  await writeFile(`${file}-earlier.png`, before);
  const rows = bands.map(({ top, bottom }) => `${top}-${bottom}px`).join(", ");
  return [
    `looks different ${rows} down the picture: ${file}-diff.png, was ${file}-earlier.png`,
  ];
};

const checkAt = async (browser, { current, earlier, file, ...job }) => {
  const [now, before] = await Promise.all([
    picturePage(browser, current, job),
    earlier && picturePage(browser, earlier, { ...job, still: undefined }),
  ]);
  const problems = [
    ...now.problems,
    ...now.faults,
    ...(before?.problems ?? []).map((problem) => `earlier build: ${problem}`),
  ];
  if (!now.picture) return { problems };
  const saved = `${file}.png`;
  await writeFile(saved, now.picture);
  if (before?.picture)
    problems.push(...(await differences(before.picture, now.picture, file)));
  return { saved, problems };
};

const fileName = (path) =>
  path.replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "") || "home";

const run = async ({ paths, widths, site, compare, ...job }) => {
  const openSites = [];
  let browser;
  try {
    const current = await openSite(site);
    openSites.push(current);
    const earlier = compare && (await openSite(compare));
    if (earlier) openSites.push(earlier);
    browser = await chromium.launch({
      channel: "chrome",
      args: ["--disable-gpu"],
    });
    const folder = await mkdtemp(join(tmpdir(), "check-page-"));

    for (const path of paths) {
      const checks = widths.map(async (width) => {
        const file = join(folder, `${fileName(path)}-${width}`);
        const result = await checkAt(browser, {
          ...job,
          current,
          earlier,
          path,
          width,
          file,
        });
        return { width, ...result };
      });
      for (const { width, saved, problems } of await Promise.all(checks)) {
        console.log(`${path} at ${width}px: ${saved ?? "no picture"}`);
        for (const problem of problems) console.log(`  ✗ ${problem}`);
        if (problems.length > 0) process.exitCode = 1;
      }
    }
  } finally {
    await browser?.close();
    await Promise.all(openSites.map(({ close }) => close()));
  }
};

let options;
try {
  options = readArguments();
} catch (error) {
  console.error(`${error.message}\n${usage}`);
  process.exit(1);
}
await run(options);
