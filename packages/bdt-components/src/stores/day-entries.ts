import type { Day, DayCount, IsoDate } from "@tdee/types/src/bdt";
import { atom } from "nanostores";

export type DayRange = { from: IsoDate; to: IsoDate };

export type DayEntries<T> = {
  chosen?: DayRange;
  status: "loading" | "loaded" | "error";
  entries: T[];
};

async function fetchEntries<T>(url: string): Promise<T[]> {
  const response = await fetch(url);
  if (response.status === 404) return [];
  // Stryker disable next-line StringLiteral: response or error text
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

export function createDayStore<T>(
  urlFor: (day: IsoDate) => string,
  latest?: Day<T>,
) {
  const store = atom<DayEntries<T>>({
    chosen: latest && { from: latest.day, to: latest.day },
    status: "loaded",
    entries: latest?.entries ?? [],
  });

  const load = async (chosen: DayRange, days: IsoDate[]) => {
    const loading: DayEntries<T> = { chosen, status: "loading", entries: [] };
    store.set(loading);
    const stillSelected = () => store.get() === loading;
    try {
      const entries = await Promise.all(
        days.map((day) => fetchEntries<T>(urlFor(day))),
      );
      if (stillSelected())
        store.set({ chosen, status: "loaded", entries: entries.flat() });
    } catch {
      if (stillSelected()) store.set({ chosen, status: "error", entries: [] });
    }
  };

  const select = (day: IsoDate) => load({ from: day, to: day }, [day]);

  const selectWeek = (days: DayCount[]) =>
    load(
      { from: days[0]!.day, to: days.at(-1)!.day },
      days.filter(({ value }) => value > 0).map(({ day }) => day),
    );

  return Object.assign(store, { select, selectWeek });
}
