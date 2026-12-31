import { load, type CheerioAPI } from "cheerio";

export interface Away {
  address: string;
  domain: string;
}

const LONGEST_SUMMARY = 170;
const SHORTEST_SUMMARY = 41;
const WORDS_IN_SUMMARY = 26;

const LINK_LABEL = /^Link\b[\s:.–—-]*/;
const UPDATE_LABEL = /^Update\b/;
const PINBOARD = "Pinboard";
const PINBOARD_CREDIT = `federated from ${PINBOARD}`;

const sentences = new Intl.Segmenter("en-GB", { granularity: "sentence" });

const tidy = (text: string): string => text.trim().replace(/\s+/g, " ");

const unlabelled = (text: string): string => text.replace(LINK_LABEL, "");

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

const removeUpdateNotice = ($: CheerioAPI): void => {
  const opening = $("body > p:first-child");
  const inItalics = tidy(opening.children("em").text());
  if (UPDATE_LABEL.test(inItalics) && inItalics === tidy(opening.text()))
    opening.remove();
};

export const summaryOf = (html: string): string => {
  const $ = load(html);
  removeUpdateNotice($);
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
        !`.${domain}`.endsWith(".breakfastdinnertea.co.uk") &&
        words !== PINBOARD,
    );
  const away =
    links.find(({ words }) => LINK_LABEL.test(words)) ?? links.at(-1);
  return away && { ...away, words: unlabelled(away.words) };
};

export const remarkOf = (html: string, address: string): string => {
  const $ = load(html);
  const linksAway = (within?: Parameters<typeof $>[1]) =>
    $("a", within).filter((_, link) => $(link).attr("href") === address);

  linksAway()
    .filter((_, link) => !unlabelled(tidy($(link).text())))
    .remove();
  $("p")
    .filter((_, line) => {
      const rest = $(line).clone();
      linksAway(rest).remove();
      return ["", ".", PINBOARD_CREDIT].includes(unlabelled(tidy(rest.text())));
    })
    .remove();

  return wordsIn($).replace(/ \.$/, "");
};
