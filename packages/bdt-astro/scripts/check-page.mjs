// Checks how one page of the built site renders, in headless Chrome at desktop and phone widths.
// Usage, after `pnpm deploy-all`: pnpm check-page <path> [button name...]
//   pnpm check-page /films/ "Week 11: 1 film"
// Clicks each named button in turn, saves a full-page screenshot per width and prints its path.
// Exits 1 on sideways scroll, an uncaught error, a console error, a missing page, a missing button,
// or a picture whose SVG filter is missing or on the page twice. Playwright's own `screenshot`
// command does no clicks or checks. Needs Google Chrome.
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { preview } from "astro";
import { chromium } from "playwright-core";

const widths = { desktop: 1280, phone: 390 };

const [path, ...buttons] = process.argv.slice(2);
if (!path) {
  console.error("Usage: pnpm check-page <path> [button name...]");
  process.exit(1);
}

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

const checkAt = async (browser, { url, buttons, width, screenshot }) => {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  page.setDefaultTimeout(5000);
  const problems = [];
  const settled = watchRequests(page);
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  try {
    const response = await page.goto(url);
    await settled();
    if (!response.ok()) problems.push(`${url} returned ${response.status()}`);
    for (const name of buttons) {
      await page
        .getByRole("button", { name, exact: true })
        .first()
        .click()
        .catch(() => problems.push(`couldn't click a button named "${name}"`));
      await settled();
    }
  } catch (error) {
    problems.push(error.message.split("\n")[0]);
  }

  const filters = await page.evaluate(() => {
    const used = [...document.querySelectorAll("[filter], [style*=filter]")]
      .map((el) => el.getAttribute("filter") ?? el.style.filter)
      .flatMap((filter) => filter.match(/(?<=url\("?#)[\w-]+/) ?? []);
    return [...new Set(used)].map((id) => ({
      id,
      count: document.querySelectorAll(`filter[id="${id}"]`).length,
    }));
  });
  for (const { id, count } of filters)
    if (count !== 1) problems.push(`has ${count} filters named "${id}"`);

  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  if (overflow > 0) problems.push(`scrolls sideways by ${overflow}px`);
  await page.screenshot({ path: screenshot, fullPage: true });
  await page.close();
  return problems;
};

const server = await preview({
  root: fileURLToPath(new URL("..", import.meta.url)),
  logLevel: "error",
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const url = new URL(path, `http://localhost:${server.port}`).href;
  const folder = await mkdtemp(join(tmpdir(), "check-page-"));

  for (const [name, width] of Object.entries(widths)) {
    const screenshot = join(folder, `${name}.png`);
    const problems = await checkAt(browser, {
      url,
      buttons,
      width,
      screenshot,
    });
    console.log(`${name} (${width}px): ${screenshot}`);
    for (const problem of problems) console.log(`  ✗ ${problem}`);
    if (problems.length > 0) process.exitCode = 1;
  }
} finally {
  await browser?.close();
  await server.stop();
}
