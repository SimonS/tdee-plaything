import type { JSX } from "react";
import type { NamedLink } from "@tdee/data-wranglers/src/writing";
import { linkRow } from "../interactions/link-row.module.css";
import { touchTarget } from "../interactions/touch-target.module.css";
import { SpotMark } from "../square/spot-mark";
import type { Spot } from "../tokens/tokens";
import { credits } from "../typography/credits.module.css";

export interface CreditLink extends NamedLink {
  spot?: Spot;
}

interface CreditLinksProps {
  label: string;
  links: CreditLink[];
}

export const CreditLinks = ({
  label,
  links,
}: CreditLinksProps): JSX.Element => (
  <nav className={credits} aria-label={label}>
    <ul className={linkRow}>
      {links.map(({ name, address, spot }) => (
        <li key={address}>
          <a className={touchTarget} href={address}>
            {spot && <SpotMark spot={spot} />}
            {name}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);
