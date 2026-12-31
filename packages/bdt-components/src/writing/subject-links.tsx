import type { JSX } from "react";
import type { Subject } from "@tdee/data-wranglers/src/writing";
import { linkRow } from "../interactions/link-row.module.css";
import { touchTarget } from "../interactions/touch-target.module.css";
import { credits } from "../typography/credits.module.css";

export const SubjectLinks = ({
  subjects,
}: {
  subjects: Subject[];
}): JSX.Element => (
  <nav className={credits} aria-label="Subjects">
    <ul className={linkRow}>
      {subjects.map(({ name, address }) => (
        <li key={address}>
          <a className={touchTarget} href={address}>
            {name}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);
