import { createDayStore } from "./day-entries";
import { respondWith, stubFetch } from "../test-support/stub-fetch";

type Entry = { title: string };

const fetchMock = stubFetch();

const urlFor = (day: string) => `/things/day/${day}.json`;

it("starts idle, with no day selected and no entries", () => {
  const store = createDayStore<Entry>(urlFor);

  expect(store.get()).toEqual({ status: "idle", entries: [] });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("loads the selected day's entries from its file", async () => {
  fetchMock.mockReturnValue(respondWith(200, [{ title: "First" }]));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-01");

  expect(fetchMock).toHaveBeenCalledWith("/things/day/2022-01-01.json");
  expect(store.get()).toEqual({
    selected: "2022-01-01",
    status: "loaded",
    entries: [{ title: "First" }],
  });
});

it("treats a day with no file as a day with no entries", async () => {
  fetchMock.mockReturnValue(respondWith(404));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-02");

  expect(store.get()).toEqual({
    selected: "2022-01-02",
    status: "loaded",
    entries: [],
  });
});

it("reports an error when the server fails", async () => {
  fetchMock.mockReturnValue(respondWith(500));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-03");

  expect(store.get()).toEqual({
    selected: "2022-01-03",
    status: "error",
    entries: [],
  });
});

it("reports an error when the request can't be made", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-03");

  expect(store.get()).toEqual({
    selected: "2022-01-03",
    status: "error",
    entries: [],
  });
});

it("shows the day as loading, without the previous day's entries, until its file arrives", async () => {
  fetchMock.mockReturnValueOnce(respondWith(200, [{ title: "First" }]));
  const store = createDayStore<Entry>(urlFor);
  await store.select("2022-01-01");

  fetchMock.mockReturnValueOnce(new Promise<Response>(() => {}));
  void store.select("2022-01-02");

  expect(store.get()).toEqual({
    selected: "2022-01-02",
    status: "loading",
    entries: [],
  });
});

const deferred = () => {
  let resolve: (response: Response) => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<Response>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

it("ends on the second day when the first day's file arrives after it", async () => {
  const slow = deferred();
  fetchMock
    .mockReturnValueOnce(slow.promise)
    .mockReturnValueOnce(respondWith(200, [{ title: "Second" }]));
  const store = createDayStore<Entry>(urlFor);

  const first = store.select("2022-01-01");
  await store.select("2022-01-02");
  slow.resolve(await respondWith(200, [{ title: "First" }]));
  await first;

  expect(store.get()).toEqual({
    selected: "2022-01-02",
    status: "loaded",
    entries: [{ title: "Second" }],
  });
});

it("ends on the second day when the first day's request fails after it", async () => {
  const slow = deferred();
  fetchMock
    .mockReturnValueOnce(slow.promise)
    .mockReturnValueOnce(respondWith(200, [{ title: "Second" }]));
  const store = createDayStore<Entry>(urlFor);

  const first = store.select("2022-01-01");
  await store.select("2022-01-02");
  slow.reject(new TypeError("Failed to fetch"));
  await first;

  expect(store.get()).toEqual({
    selected: "2022-01-02",
    status: "loaded",
    entries: [{ title: "Second" }],
  });
});
