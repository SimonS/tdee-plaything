export const PAGE_SIZE = 10;

export const firstPageOf = <T>(entries: T[]) => ({
  data: entries.slice(0, PAGE_SIZE),
  currentPage: 1,
  lastPage: Math.ceil(entries.length / PAGE_SIZE),
});
