import type { IsoDate } from "@tdee/types/src/bdt";
import { atom } from "nanostores";

export type DayEntries<T> = {
  selected?: IsoDate;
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

  const select = async (day: IsoDate) => {
    store.set({ selected: day, status: "loading", entries: [] });
    const stillSelected = () => store.get().selected === day;
    try {
      const entries = await fetchEntries<T>(urlFor(day));
      if (stillSelected())
        store.set({ selected: day, status: "loaded", entries });
    } catch {
      if (stillSelected())
        store.set({ selected: day, status: "error", entries: [] });
    }
  };

  return Object.assign(store, { select });
}
