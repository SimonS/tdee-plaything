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

export interface IncompleteEpisode {
  episode: string;
  missing: string[];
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
  const text = (name: string) => attribs[name] || undefined;
  const required = {
    title: text("title"),
    overcastUrl: text("overcastUrl"),
    enclosureUrl: text("enclosureUrl"),
    pubDate: toDate(attribs["pubDate"]),
    userUpdatedDate: toDate(attribs["userUpdatedDate"]),
  };
  const { title, overcastUrl, enclosureUrl, pubDate, userUpdatedDate } =
    required;

  if (title && overcastUrl && enclosureUrl && pubDate && userUpdatedDate) {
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

  return {
    episode: title ?? overcastUrl ?? attribs["overcastId"] ?? "",
    missing: Object.entries(required)
      .filter(([, value]) => value === undefined)
      .map(([name]) => name),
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
