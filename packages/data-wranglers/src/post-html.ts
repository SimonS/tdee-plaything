import { load, type CheerioAPI } from "cheerio";

export interface Away {
  address: string;
  domain: string;
}

const LONGEST_SUMMARY = 170;
const SHORTEST_SUMMARY = 41;
const WORDS_IN_SUMMARY = 26;

const sentences = new Intl.Segmenter("en-GB", { granularity: "sentence" });

const tidy = (text: string): string => text.trim().replace(/\s+/g, " ");

const wordsIn = ($: CheerioAPI): string => {
  $("style, script").remove();
  return tidy($.text());
};

export const textOf = (html: string): string => wordsIn(load(html));

export const firstWords = (text: string, count: number): string => {
  const words = text.split(" ");
  const start = words.slice(0, count).join(" ");
  return words.length > count ? `${start}…` : start;
};

export const summaryOf = (html: string): string => {
  const $ = load(html);
  $("h1, h2, h3, h4, h5, h6").remove();
  const text = wordsIn($);

  let summary = "";
  for (const { segment } of sentences.segment(text)) {
    if ((summary + segment).trimEnd().length > LONGEST_SUMMARY) break;
    summary += segment;
  }
  summary = summary.trimEnd();

  return summary.length < SHORTEST_SUMMARY
    ? firstWords(text, WORDS_IN_SUMMARY)
    : summary;
};

const siteOf = (address: string): string =>
  URL.canParse(address) ? new URL(address).hostname : "";

export const awayIn = (
  html: string,
): (Away & { words: string }) | undefined => {
  const $ = load(html);
  const links = $("a[href]")
    .toArray()
    .map((link) => {
      const address = $(link).attr("href")!;
      return {
        address,
        domain: siteOf(address).replace(/^www\./, ""),
        words: tidy($(link).text()),
      };
    })
    .filter(
      ({ domain, words }) =>
        domain &&
        !domain.endsWith("breakfastdinnertea.co.uk") &&
        words !== "Pinboard",
    );
  const away = links.find(({ words }) => /^Link\b/.test(words)) ?? links.at(-1);
  return away && { ...away, words: away.words.replace(/^Link\b\W*/, "") };
};

export const remarkOf = (html: string, address: string): string => {
  const $ = load(html);
  $("p")
    .filter((_, line) => {
      const rest = $(line).clone();
      rest
        .find("a")
        .filter((_, link) => $(link).attr("href") === address)
        .remove();
      return /^(Link:|federated from Pinboard)?\W*$/.test(tidy(rest.text()));
    })
    .remove();

  return wordsIn($).replace(/ Link\.?$/, "");
};
