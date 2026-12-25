import type { CSSProperties, JSX } from "react";
import { Square } from "../credits/square";
import { spotColour, type Spot } from "../tokens/tokens";
import { credits } from "../typography/credits.module.css";
import { mainMenu } from "./nav.module.css";

export type Section =
  "everything" | "films" | "podcasts" | "activities" | "weigh-ins" | "now";

type Mark = Spot | "ink" | "muted";

const markColour = (mark: Mark): string =>
  mark === "ink" || mark === "muted" ? `var(--${mark})` : spotColour(mark);

const sections: {
  section: Section;
  path: string;
  label: string;
  mark: Mark;
}[] = [
  { section: "everything", path: "lifelog", label: "Everything", mark: "ink" },
  { section: "films", path: "films", label: "Films", mark: "films" },
  {
    section: "podcasts",
    path: "podcasts",
    label: "Podcasts",
    mark: "podcasts",
  },
  {
    section: "activities",
    path: "activities",
    label: "Activities",
    mark: "activities",
  },
  {
    section: "weigh-ins",
    path: "weight",
    label: "Weigh ins",
    mark: "weigh-ins",
  },
  { section: "now", path: "now", label: "Now", mark: "muted" },
];

export const sectionFor = (pathname: string): Section | undefined => {
  const [, first] = pathname.split("/");
  return sections.find(({ path }) => path === first)?.section;
};

export const Nav = ({ current }: { current?: Section }): JSX.Element => (
  <nav className={mainMenu} aria-label="Sections">
    <ul>
      {sections.map(({ section, path, label, mark }) => (
        <li key={section}>
          <a
            href={`/${path}/`}
            aria-current={section === current ? "page" : undefined}
            style={{ "--nav-spot": markColour(mark) } as CSSProperties}
          >
            <Square colour="var(--nav-spot)" />
            <span className={credits}>{label}</span>
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

export default Nav;
