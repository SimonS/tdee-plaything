import { createDayStore } from "./day-entries";
import { respondWith, stubFetch } from "../test-support/stub-fetch";

type Entry = { title: string };

const fetchMock = stubFetch();

const urlFor = (day: string) => `/things/day/${day}.json`;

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

  await store.select("2022-01-01");

  expect(fetchMock).toHaveBeenCalledWith("/things/day/2022-01-01.json");
  expect(store.get()).toEqual({
    chosen: { from: "2022-01-01", to: "2022-01-01" },
    status: "loaded",
    entries: [{ title: "First" }],
  });
});

it("treats a day with no file as a day with no entries", async () => {
  fetchMock.mockReturnValue(respondWith(404));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-02");

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-02", to: "2022-01-02" },
    status: "loaded",
    entries: [],
  });
});

it("reports an error when the server fails", async () => {
  fetchMock.mockReturnValue(respondWith(500));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-03");

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-03", to: "2022-01-03" },
    status: "error",
    entries: [],
  });
});

it("reports an error when the request can't be made", async () => {
  fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
  const store = createDayStore<Entry>(urlFor);

  await store.select("2022-01-03");

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-03", to: "2022-01-03" },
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
    chosen: { from: "2022-01-02", to: "2022-01-02" },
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

  const first = store.select("2022-01-01");
  await store.select("2022-01-02");
  slow.reject(new TypeError("Failed to fetch"));
  await first;

  expect(store.get()).toEqual({
    chosen: { from: "2022-01-02", to: "2022-01-02" },
    status: "loaded",
    entries: [{ title: "Second" }],
  });
});

describe("selectWeek", () => {
  const week = [
    { day: "2022-01-03", value: 0 },
    { day: "2022-01-04", value: 1 },
    { day: "2022-01-05", value: 0 },
    { day: "2022-01-06", value: 2 },
    { day: "2022-01-09", value: 0 },
  ];

  it("loads the entries of the week's counted days, in date order", async () => {
    const slow = deferred();
    fetchMock
      .mockReturnValueOnce(slow.promise)
      .mockReturnValueOnce(respondWith(200, [{ title: "B" }, { title: "C" }]));
    const store = createDayStore<Entry>(urlFor);

    const loading = store.selectWeek(week);
    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-09" },
      status: "loading",
      entries: [],
    });
    slow.resolve(await respondWith(200, [{ title: "A" }]));
    await loading;

    expect(fetchMock.mock.calls).toEqual([
      ["/things/day/2022-01-04.json"],
      ["/things/day/2022-01-06.json"],
    ]);
    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-09" },
      status: "loaded",
      entries: [{ title: "A" }, { title: "B" }, { title: "C" }],
    });
  });

  it("reports an error when any of its days fails", async () => {
    fetchMock
      .mockReturnValueOnce(respondWith(200, [{ title: "A" }]))
      .mockReturnValueOnce(respondWith(500));
    const store = createDayStore<Entry>(urlFor);

    await store.selectWeek(week);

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

    const first = store.selectWeek(week);
    await store.select("2022-01-03");
    slow.resolve(await respondWith(200, [{ title: "Week" }]));
    await first;

    expect(store.get()).toEqual({
      chosen: { from: "2022-01-03", to: "2022-01-03" },
      status: "loaded",
      entries: [{ title: "Day" }],
    });
  });
});
