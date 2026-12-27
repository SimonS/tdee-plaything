import type { JSX, ReactNode } from "react";
import { touchTarget } from "../interactions/touch-target.module.css";
import { credits } from "../typography/credits.module.css";
import * as styles from "./pagination.module.css";

interface PageLinkProps {
  href: string;
  children: ReactNode;
}

const PageLink = ({ href, children }: PageLinkProps): JSX.Element => (
  <a className={`${credits} ${touchTarget} ${styles.link}`} href={href}>
    {children}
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
        <div className={styles.newer}>
          <PageLink href={hrefOf(1)}>Newest</PageLink>
          <PageLink href={hrefOf(page - 1)}>
            <span aria-hidden="true">←</span>Newer
          </PageLink>
        </div>
      )}
      <p
        // Stryker disable next-line StringLiteral: visual only
        className={`${credits} ${styles.position}`}
      >
        {page} of {lastPage}
      </p>
      {page < lastPage && (
        <div className={styles.older}>
          <PageLink href={hrefOf(page + 1)}>
            Older<span aria-hidden="true">→</span>
          </PageLink>
          <PageLink href={hrefOf(lastPage)}>Oldest</PageLink>
        </div>
      )}
    </nav>
  );
};

export default Pagination;
