import type { JSX } from "react";
import * as paginationStyles from "./pagination.module.css";

interface PaginationProps {
  pageInfo: { hasNextPage?: boolean; hasPreviousPage?: boolean };
  pageNumber?: number;
  urlRoot: string;
}

export const Pagination = ({
  pageInfo,
  pageNumber = 1,
  urlRoot,
}: PaginationProps): JSX.Element => (
  <nav className={paginationStyles.pagination}>
    {pageInfo.hasPreviousPage && (
      <a href={`${urlRoot}/${pageNumber - 1}`}>&lt; Previous</a>
    )}
    {pageInfo.hasNextPage && (
      <a
        className={paginationStyles.next}
        href={`${urlRoot}/${pageNumber + 1}`}
      >
        Next &gt;
      </a>
    )}
  </nav>
);

export default Pagination;
