import type { PostOrder, WithPostOrder } from "@tdee/types/src/bdt";

export const newestPostFirst = (a: PostOrder, b: PostOrder) =>
  a.date === b.date ? b.databaseId - a.databaseId : a.date < b.date ? 1 : -1;

export const withoutPostOrder = <T extends object>({
  date: _date,
  databaseId: _databaseId,
  ...entry
}: WithPostOrder<T>): T => entry as T;
