import type { CSSProperties, JSX } from "react";
import type { CreditLink } from "../credits/credit-links";
import { linkRow } from "../interactions/link-row.module.css";
import { touchTarget } from "../interactions/touch-target.module.css";
import { underlineOnHover } from "../interactions/underline-on-hover.module.css";
import { QuarteredSquare } from "../square/quartered-square";
import { Square } from "../square/square";
import { spotColour, type Spot } from "../tokens/tokens";
import { credits } from "../typography/credits.module.css";
import { besideLogo, mainMenu } from "./nav.module.css";

export type Section =
  | "everything"
  | "films"
  | "podcasts"
  | "activities"
  | "weigh-ins"
  | "writing"
  | "now";

type Mark = Spot | "ink" | "muted";

const markColour = (mark: Mark): string =>
  mark === "ink" || mark === "muted" ? `var(--${mark})` : spotColour(mark);

const paths: Record<Section, string> = {
  everything: "everything",
  films: "films",
  podcasts: "podcasts",
  activities: "activities",
  "weigh-ins": "weight",
  writing: "writing",
  now: "now",
};

const sections: { section: Section; label: string; mark: Mark }[] = [
  { section: "everything", label: "Everything", mark: "ink" },
  { section: "films", label: "Films", mark: "films" },
  { section: "podcasts", label: "Podcasts", mark: "podcasts" },
  { section: "activities", label: "Activities", mark: "activities" },
  { section: "weigh-ins", label: "Weigh ins", mark: "weigh-ins" },
  { section: "writing", label: "Writing", mark: "writing" },
  { section: "now", label: "Now", mark: "muted" },
];

export const sectionHref = (section: Section): string => `/${paths[section]}/`;

export const spotSectionLink = (section: Section & Spot): CreditLink => ({
  name: sections.find((listed) => listed.section === section)!.label,
  address: sectionHref(section),
  spot: section,
});

export const sectionFor = (pathname: string): Section | undefined => {
  const [, first] = pathname.split("/");
  return sections.find(({ section }) => paths[section] === first)?.section;
};

export const Nav = ({ current }: { current?: Section }): JSX.Element => (
  <nav className={mainMenu} aria-label="Sections">
    <ul className={linkRow}>
      {sections.map(({ section, label, mark }) => (
        <li
          key={section}
          className={section === "now" ? besideLogo : undefined}
        >
          <a
            className={touchTarget}
            href={sectionHref(section)}
            aria-current={section === current ? "page" : undefined}
            style={{ "--nav-spot": markColour(mark) } as CSSProperties}
          >
            {section === "everything" ? (
              <QuarteredSquare
                spots={["films", "podcasts", "activities", "weigh-ins"]}
              />
            ) : (
              <Square colour="var(--nav-spot)" />
            )}
            <span className={`${credits} ${underlineOnHover}`}>{label}</span>
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

export default Nav;
