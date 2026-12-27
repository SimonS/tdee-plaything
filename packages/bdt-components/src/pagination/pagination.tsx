import type { JSX } from "react";
import { touchTarget } from "../interactions/touch-target.module.css";
import { credits } from "../typography/credits.module.css";
import * as styles from "./pagination.module.css";

// Stryker disable ObjectLiteral,StringLiteral: visual only
const icons = {
  Newest: "M3 3V15M16 3L9 9L16 15",
  Newer: "M12 3L5 9L12 15",
  Older: "M6 3L13 9L6 15",
  Oldest: "M2 3L9 9L2 15M15 3V15",
};
// Stryker restore ObjectLiteral,StringLiteral

interface PageLinkProps {
  name: keyof typeof icons;
  href: string;
}

const PageLink = ({ name, href }: PageLinkProps): JSX.Element => (
  <a
    className={`${touchTarget} ${styles.link}`}
    href={href}
    aria-label={name}
    title={name}
  >
    <svg className={styles.icon} viewBox="0 0 18 18" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  </a>
);

interface PaginationProps {
  urlRoot: string;
  page: number;
  lastPage: number;
}

export const Pagination = ({
  urlRoot,
  page,
  lastPage,
}: PaginationProps): JSX.Element => {
  const hrefOf = (target: number) => `${urlRoot}/${target}/`;
  return (
    <nav className={styles.pagination} aria-label="Pages">
      {page > 1 && (
        <div className={styles.links}>
          <PageLink name="Newest" href={hrefOf(1)} />
          <PageLink name="Newer" href={hrefOf(page - 1)} />
        </div>
      )}
      <p
        // Stryker disable next-line StringLiteral: visual only
        className={`${credits} ${styles.position}`}
      >
        {page} of {lastPage}
      </p>
      {page < lastPage && (
        <div className={styles.links}>
          <PageLink name="Older" href={hrefOf(page + 1)} />
          <PageLink name="Oldest" href={hrefOf(lastPage)} />
        </div>
      )}
    </nav>
  );
};

export default Pagination;
