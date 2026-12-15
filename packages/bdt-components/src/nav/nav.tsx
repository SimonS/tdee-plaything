import type { CSSProperties, JSX } from "react";
import { credits } from "../credits/credits.module.css";
import { mainMenu, square } from "./nav.module.css";

export type Section =
  "everything" | "films" | "podcasts" | "activities" | "weigh-ins" | "now";

const sections: {
  section: Section;
  path: string;
  label: string;
  colour: string;
}[] = [
  {
    section: "everything",
    path: "lifelog",
    label: "Everything",
    colour: "var(--ink)",
  },
  {
    section: "films",
    path: "films",
    label: "Films",
    colour: "var(--spot-films)",
  },
  {
    section: "podcasts",
    path: "podcasts",
    label: "Podcasts",
    colour: "var(--spot-podcasts)",
  },
  {
    section: "activities",
    path: "activities",
    label: "Activities",
    colour: "var(--spot-activities)",
  },
  {
    section: "weigh-ins",
    path: "weight",
    label: "Weigh ins",
    colour: "var(--spot-weigh-ins)",
  },
  { section: "now", path: "now", label: "Now", colour: "var(--muted)" },
];

export const sectionFor = (pathname: string): Section | undefined => {
  const [, first] = pathname.split("/");
  return sections.find(({ path }) => path === first)?.section;
};

export const Nav = ({ current }: { current?: Section }): JSX.Element => (
  <nav className={mainMenu} aria-label="Sections">
    <ul>
      {sections.map(({ section, path, label, colour }) => (
        <li key={section}>
          <a
            href={`/${path}/`}
            aria-current={section === current ? "page" : undefined}
            style={{ "--nav-spot": colour } as CSSProperties}
          >
            <span className={square} aria-hidden="true" />
            <span className={credits}>{label}</span>
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

export default Nav;
