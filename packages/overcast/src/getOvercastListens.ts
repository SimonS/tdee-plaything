import axios from "axios";
import { wrapper } from "axios-cookiejar-support";
import { stringify } from "querystring";
import { CookieJar } from "tough-cookie";
import { load } from "cheerio";

const cookieJar = new CookieJar();
axios.defaults.jar = cookieJar;

const urlBase = `https://overcast.fm`;
const http = wrapper(
  axios.create({
    baseURL: urlBase,
    withCredentials: true,
    jar: cookieJar,
  }),
);

export interface OvercastListen {
  pubDate: Date;
  title: string;
  overcastUrl: string;
  sourceUrl: string;
  url?: string;
  userUpdatedDate: Date;
  feedUrl: string;
}

export const loginToOvercast = async (email: string, password: string) => {
  const loginURL = `/login`;

  const authParams = {
    then: "podcasts",
    email,
    password,
  };

  const resp = await http.post(`${urlBase}${loginURL}`, stringify(authParams));

  return resp.request.path === "/podcasts";
};

const listenAttributes = [
  "title",
  "overcastUrl",
  "enclosureUrl",
  "pubDate",
  "userUpdatedDate",
] as const;

export type ListenAttribute = (typeof listenAttributes)[number];

export interface IncompleteEpisode {
  episode: string;
  missing: ListenAttribute[];
}

export interface OvercastListens {
  listens: OvercastListen[];
  incomplete: IncompleteEpisode[];
}

type EpisodeAttributes = Record<string, string | undefined>;

const toDate = (value: string | undefined) => {
  const date = new Date(value ?? "");
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const parseEpisode = (
  attribs: EpisodeAttributes,
  feedUrl: string,
): OvercastListen | IncompleteEpisode => {
  const { title, overcastUrl, enclosureUrl } = attribs;
  const pubDate = toDate(attribs["pubDate"]);
  const userUpdatedDate = toDate(attribs["userUpdatedDate"]);

  if (
    title !== undefined &&
    overcastUrl !== undefined &&
    enclosureUrl !== undefined &&
    pubDate &&
    userUpdatedDate
  ) {
    return {
      pubDate,
      title,
      overcastUrl,
      sourceUrl: enclosureUrl,
      url: attribs["url"],
      userUpdatedDate,
      feedUrl,
    };
  }

  const found = { title, overcastUrl, enclosureUrl, pubDate, userUpdatedDate };
  return {
    episode: title ?? overcastUrl ?? attribs["overcastId"] ?? "unidentified",
    missing: listenAttributes.filter((name) => found[name] === undefined),
  };
};

export const getOvercastListens = async (
  since?: Date,
): Promise<OvercastListens> => {
  const opmlURL = `/account/export_opml/extended`;
  const opmlFile = await (await http.get(`${urlBase}${opmlURL}`)).data;

  const overcastFile = load(opmlFile, {
    xmlMode: true,
  });

  const listenedSince = (attribs: EpisodeAttributes) => {
    const listened = toDate(attribs["userUpdatedDate"]);
    return !since || !listened || listened > since;
  };

  const episodes = overcastFile("[type='podcast-episode'][played=1]")
    .toArray()
    .filter((el) => listenedSince(el.attribs))
    .map((el) =>
      parseEpisode(el.attribs, overcastFile(el).parent().attr("xmlUrl") || ""),
    );

  return {
    listens: episodes.filter(
      (episode): episode is OvercastListen => !("missing" in episode),
    ),
    incomplete: episodes.filter(
      (episode): episode is IncompleteEpisode => "missing" in episode,
    ),
  };
};
