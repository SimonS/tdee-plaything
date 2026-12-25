import type { DayCount, IsoDate } from "@tdee/types/src/bdt";
import { atom } from "nanostores";

export type DayEntries<T> = {
  selected?: IsoDate;
  until?: IsoDate;
  status: "idle" | "loading" | "loaded" | "error";
  entries: T[];
};

async function fetchEntries<T>(url: string): Promise<T[]> {
  const response = await fetch(url);
  if (response.status === 404) return [];
  // Stryker disable next-line StringLiteral: response or error text
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

export function createDayStore<T>(urlFor: (day: IsoDate) => string) {
  const store = atom<DayEntries<T>>({ status: "idle", entries: [] });

  const load = async (
    selection: Pick<DayEntries<T>, "selected" | "until">,
    days: IsoDate[],
  ) => {
    const loading: DayEntries<T> = {
      ...selection,
      status: "loading",
      entries: [],
    };
    store.set(loading);
    const stillSelected = () => store.get() === loading;
    try {
      const entries = await Promise.all(
        days.map((day) => fetchEntries<T>(urlFor(day))),
      );
      if (stillSelected())
        store.set({ ...selection, status: "loaded", entries: entries.flat() });
    } catch {
      if (stillSelected())
        store.set({ ...selection, status: "error", entries: [] });
    }
  };

  const select = (day: IsoDate) => load({ selected: day }, [day]);

  const selectWeek = (days: DayCount[]) =>
    load(
      { selected: days[0]!.day, until: days.at(-1)!.day },
      days.filter(({ value }) => value > 0).map(({ day }) => day),
    );

  return Object.assign(store, { select, selectWeek });
}
