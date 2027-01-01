import { createDayStore } from "./day-entries";
import { deferred } from "../test-support/deferred";
import { respondWith, stubFetch } from "../test-support/stub-fetch";

type Entry = { title: string };

const fetchMock = stubFetch();

const urlFor = (day: string) => `/things/day/${day}.json`;

const logged = (day: string) => [{ day, value: 1 }];

it("starts on the latest day, without fetching its entries", () => {
  const store = createDayStore<Entry>(urlFor, {
    day: "2022-01-01",
    entries: [{ title: "Latest" }],
  });

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-01", to: "2022-01-01" },
    status: "loaded",
    entries: [{ title: "Latest" }],
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

it("starts with no day and no entries when nothing has been logged", () => {
  expect(createDayStore<Entry>(urlFor).get()).toEqual({
    status: "loaded",
    entries: [],
  });
});

it("loads the selected day's entries from its file", async () => {
  fetchMock.mockReturnValue(respondWith(200, [{ title: "First" }]));
  const store = createDayStore<Entry>(urlFor);

  await store.select(logged("2022-01-01"));

  expect(fetchMock).toHaveBeenCalledWith("/things/day/2022-01-01.json");
  expect(store.get()).toEqual({
    chosen: { from: "2022-01-01", to: "2022-01-01" },
    status: "loaded",
    entries: [{ title: "First" }],
  });
});

it("shows a day with nothing logged as empty, without a request", async () => {
  const store = createDayStore<Entry>(urlFor);

  await store.select([{ day: "2022-01-02", value: 0 }]);

  expect(fetchMock).not.toHaveBeenCalled();
  expect(store.get()).toEqual({
    chosen: { from: "2022-01-02", to: "2022-01-02" },
    status: "loaded",
    entries: [],
  });
});

it.each([
  ["is missing", 404],
  ["can't be served", 500],
])("reports an error when the day's file %s", async (_, status) => {
  fetchMock.mockReturnValue(respondWith(status));
  const store = createDayStore<Entry>(urlFor);

  await store.select(logged("2022-01-03"));

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-03", to: "2022-01-03" },
    status: "error",
    entries: [],
  });
});

it("reports an error when the request can't be made", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  const store = createDayStore<Entry>(urlFor);

  await store.select(logged("2022-01-03"));

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-03", to: "2022-01-03" },
    status: "error",
    entries: [],
  });
});

it("shows the day as loading, without the previous day's entries, until its file arrives", async () => {
  fetchMock.mockReturnValueOnce(respondWith(200, [{ title: "First" }]));
  const store = createDayStore<Entry>(urlFor);
  await store.select(logged("2022-01-01"));

  fetchMock.mockReturnValueOnce(new Promise<Response>(() => {}));
  void store.select(logged("2022-01-02"));

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-02", to: "2022-01-02" },
    status: "loading",
    entries: [],
  });
});

it("ends on the second day when the first day's file arrives after it", async () => {
  const slow = deferred();
  fetchMock
    .mockReturnValueOnce(slow.promise)
    .mockReturnValueOnce(respondWith(200, [{ title: "Second" }]));
  const store = createDayStore<Entry>(urlFor);

  const first = store.select(logged("2022-01-01"));
  await store.select(logged("2022-01-02"));
  slow.resolve(await respondWith(200, [{ title: "First" }]));
  await first;

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-02", to: "2022-01-02" },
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

  const first = store.select(logged("2022-01-01"));
  await store.select(logged("2022-01-02"));
  slow.reject(new TypeError("Failed to fetch"));
  await first;

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-02", to: "2022-01-02" },
    status: "loaded",
    entries: [{ title: "Second" }],
  });
});

describe("a week", () => {
  const week = [
    { day: "2022-01-03", value: 0 },
    { day: "2022-01-04", value: 1 },
    { day: "2022-01-05", value: 0 },
    { day: "2022-01-06", value: 2 },
    { day: "2022-01-09", value: 0 },
  ];

  it("loads the entries of the week's counted days, the newest day first", async () => {
    const slow = deferred();
    fetchMock
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(respondWith(200, [{ title: "A" }]));
    const store = createDayStore<Entry>(urlFor);

    const loading = store.select(week);
    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-09" },
      status: "loading",
      entries: [],
    });
    slow.resolve(await respondWith(200, [{ title: "C" }, { title: "B" }]));
    await loading;

    expect(fetchMock.mock.calls).toEqual([
      ["/things/day/2022-01-06.json"],
      ["/things/day/2022-01-04.json"],
    ]);
    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-09" },
      status: "loaded",
      entries: [{ title: "C" }, { title: "B" }, { title: "A" }],
    });
  });

  it.each([
    ["is missing", 404],
    ["can't be served", 500],
  ])("reports an error when one of its files %s", async (_, status) => {
    fetchMock
      .mockReturnValueOnce(respondWith(200, [{ title: "A" }]))
      .mockReturnValueOnce(respondWith(status));
    const store = createDayStore<Entry>(urlFor);

    await store.select(week);

    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-09" },
      status: "error",
      entries: [],
    });
  });

  it("ends on a day selected after the week it starts", async () => {
    const slow = deferred();
    fetchMock
      .mockReturnValueOnce(slow.promise)
      .mockReturnValue(respondWith(200, [{ title: "Day" }]));
    const store = createDayStore<Entry>(urlFor);

    const first = store.select(week);
    await store.select(logged("2022-01-03"));
    slow.resolve(await respondWith(200, [{ title: "Week" }]));
    await first;

    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-03" },
      status: "loaded",
      entries: [{ title: "Day" }],
    });
  });
});
