import type { CSSProperties, JSX, ReactNode } from "react";
import type {
  Activity,
  Film,
  LifelogItem,
  Podcast,
  Weighin,
} from "@tdee/types/src/bdt";
import {
  isFilm,
  isPodcast,
  isWeighin,
} from "@tdee/data-wranglers/src/entry-kinds";
import { Credits } from "../credits/credits";
import { dateCredit } from "../dates/published-date";
import { activitySummary, activityTypeName } from "../media/activity-figures";
import { ActivitySketch } from "../media/activity-sketch";
import { FilmPicture } from "../media/film-picture";
import { Inked } from "../media/ink-block";
import { year as yearStyle } from "../media/media-entry.module.css";
import { PodcastPicture } from "../media/podcast-picture";
import { sectionHref } from "../nav/nav";
import { onSpotColour, spotColour } from "../tokens/tokens";
import * as styles from "./latest-logs.module.css";
import { WEIGHT_LINE_BOX, weightLine } from "./weight-line";

type LoggedSection = "films" | "podcasts" | "activities" | "weigh-ins";

interface Log {
  section: LoggedSection;
  type: string;
  title: string;
  released?: number;
  detail?: string;
  picture: ReactNode;
}

const shapes: Record<LoggedSection, number> = {
  films: 0.667,
  podcasts: 1,
  activities: 1.1,
  "weigh-ins": 1.1,
};

const classes = (...names: (string | false | undefined)[]): string =>
  // Stryker disable next-line MethodExpression: equivalent, an absent style is a class nothing uses
  names.filter(Boolean).join(" ");

const LONG_TITLE = 25;

const filmLog = (film: Film): Log => ({
  section: "films",
  type: "Watched",
  title: film.filmTitle,
  released: film.year,
  picture: <FilmPicture film={film} posterWidth={500} alt="" />,
});

const podcastLog = (podcast: Podcast): Log => ({
  section: "podcasts",
  type: "Listened",
  title: podcast.podcastTitle,
  detail: podcast.feedTitle,
  picture: (
    <PodcastPicture
      podcast={podcast}
      sizes="(min-width: 600px) 480px, 100vw"
      alt=""
    />
  ),
});

const weighinLog = ({ weight }: Weighin, weighins: Weighin[]): Log => ({
  section: "weigh-ins",
  type: "Weighed",
  title: `${weight.toFixed(1)} kg`,
  picture: (
    <svg
      className={styles.weightLine}
      viewBox={WEIGHT_LINE_BOX}
      aria-hidden="true"
    >
      <Inked>
        <polyline points={weightLine(weighins)} />
      </Inked>
    </svg>
  ),
});

const activityLog = (activity: Activity): Log => ({
  section: "activities",
  type: activityTypeName(activity),
  title: activity.title,
  detail: activitySummary(activity),
  picture: <ActivitySketch size="large" activity={activity} />,
});

const logOf = ({ entry }: LifelogItem, weighins: Weighin[]): Log => {
  if (isFilm(entry)) return filmLog(entry);
  if (isPodcast(entry)) return podcastLog(entry);
  if (isWeighin(entry)) return weighinLog(entry, weighins);
  return activityLog(entry);
};

const wideOnPhone = (lead: LoggedSection): LoggedSection =>
  lead === "weigh-ins" ? "activities" : "weigh-ins";

interface TileProps {
  log: Log;
  day: string;
  place?: "lead" | "wide";
}

const Tile = ({
  log: { section, type, title, released, detail, picture },
  day,
  place,
}: TileProps): JSX.Element => {
  const look = {
    "--shape": shapes[section],
    "--tile-spot": spotColour(section),
    "--tile-on": onSpotColour(section),
  } as CSSProperties;
  const titleStyles = [
    styles.title,
    section === "podcasts" && place !== "lead" && styles.textTitle,
    section === "weigh-ins" && styles.weight,
    title.length >= LONG_TITLE && styles.longTitle,
  ];
  return (
    <a
      href={sectionHref(section)}
      className={classes(
        styles.tile,
        place === "lead" && styles.lead,
        place === "wide" && styles.wide,
      )}
      style={look}
    >
      <div className={styles.picture}>{picture}</div>
      <div className={styles.text}>
        <Credits items={[type, dateCredit(day)]} />
        <h2 className={classes(...titleStyles)}>
          {title}
          {released && (
            <>
              {" "}
              <span className={yearStyle}>{released}</span>
            </>
          )}
        </h2>
        {detail && <Credits items={[detail]} />}
      </div>
    </a>
  );
};

interface LatestLogsProps {
  latest: LifelogItem[];
  weighins: Weighin[];
}

export const LatestLogs = ({
  latest,
  weighins,
}: LatestLogsProps): JSX.Element | null => {
  const tiles = latest.map((item) => ({
    day: item.day,
    log: logOf(item, weighins),
  }));
  const [lead, ...rest] = tiles;
  if (!lead) return null;

  const wide = wideOnPhone(lead.log.section);
  return (
    <div>
      <Tile {...lead} place="lead" />
      <div className={styles.row}>
        {rest.map(({ log, day }) => (
          <Tile
            key={log.section}
            log={log}
            day={day}
            place={log.section === wide ? "wide" : undefined}
          />
        ))}
      </div>
    </div>
  );
};
