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
import { Inked } from "../media/ink-block";
import { year as yearStyle } from "../media/media-entry.module.css";
import { MissingPicture } from "../media/missing-picture";
import { tint } from "../media/tint-filters";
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
  // Stryker disable next-line MethodExpression,StringLiteral: visual only
  names.filter(Boolean).join(" ");

const LONG_TITLE = 25;

const filmLog = ({ filmTitle, year, meta }: Film): Log => ({
  section: "films",
  type: "Watched",
  title: filmTitle,
  released: year,
  picture: meta.image ? (
    <img
      src={meta.image.replace("/t/p/w154/", "/t/p/w500/")}
      alt=""
      style={{ filter: tint("films") }}
    />
  ) : (
    <MissingPicture spot="films" name={`No poster for '${filmTitle}'`} />
  ),
});

const podcastLog = ({
  podcastTitle,
  feedTitle,
  feedImage,
  feedImageSrcSet,
}: Podcast): Log => ({
  section: "podcasts",
  type: "Listened",
  title: podcastTitle,
  detail: feedTitle,
  picture: feedImage ? (
    <img
      src={feedImage}
      srcSet={feedImageSrcSet}
      sizes="(min-width: 600px) 480px, 100vw"
      alt=""
      style={{ filter: tint("podcasts") }}
    />
  ) : (
    <MissingPicture
      spot="podcasts"
      name={`No artwork for ${feedTitle || podcastTitle}`}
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

const columnsFor = (logs: Log[]): string =>
  logs.map(({ section }) => `minmax(0, ${shapes[section]}fr)`).join(" ");

const wideOnPhone = (lead: LoggedSection): LoggedSection =>
  lead === "weigh-ins" ? "activities" : "weigh-ins";

interface TileProps {
  log: Log;
  day: string;
  place?: string;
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
    section === "podcasts" && styles.textTitle,
    section === "weigh-ins" && styles.weight,
    title.length >= LONG_TITLE && styles.longTitle,
  ];
  return (
    <a
      href={sectionHref(section)}
      className={classes(styles.tile, place)}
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
  const columns = columnsFor(rest.map(({ log }) => log));
  return (
    <div
      className={styles.mosaic}
      style={{ "--columns": columns } as CSSProperties}
    >
      <Tile {...lead} place={styles.lead} />
      {rest.map(({ log, day }) => (
        <Tile
          key={log.section}
          log={log}
          day={day}
          place={log.section === wide ? styles.wide : undefined}
        />
      ))}
    </div>
  );
};

export default LatestLogs;
