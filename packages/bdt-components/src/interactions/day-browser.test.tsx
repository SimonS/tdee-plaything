import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderOnPhone } from "../test-support/phone";
import { deferred } from "../test-support/deferred";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { DayBrowser } from "./day-browser";

const fetchMock = stubFetch();

const steps = [{ from: 0, desktop: 3, phone: 2 }];

const aggregated = [
  { day: "2026-01-07", value: 1 },
  { day: "2026-01-02", value: 1 },
  { day: "2025-03-12", value: 2 },
  { day: "2025-03-10", value: 1 },
];

const latest = { day: "2026-01-07", entries: ["Latest"] };

const browser = (props = {}) => (
  <DayBrowser
    latest={latest}
    aggregated={aggregated}
    currentYear={2026}
    urlFor={(day) => `/things/day/${day}.json`}
    display={{
      empty: "No things",
      failed: "Couldn't load things",
      renderEntry: (title) => <article key={title}>{title}</article>,
    }}
    heatmap={{
      spot: "films",
      noun: { one: "thing", many: "things" },
      daySteps: steps,
      weekSteps: steps,
    }}
    {...props}
  />
);

const mark = (name: string) => screen.getByRole("button", { name });

const chosen = (page: Pick<typeof screen, "getAllByRole"> = screen) =>
  page
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => button.getAttribute("aria-label"));

beforeEach(() => {
  fetchMock.mockReturnValue(respondWith(200, ["Fetched"]));
});

describe("the chosen mark", () => {
  it("starts on the latest day", () => {
    render(browser());

    expect(chosen()).toEqual(["7 Jan 2026: 1 thing"]);
  });

  it("starts on the latest day's week on a phone, and its day once the year is open", async () => {
    const user = userEvent.setup();
    const phone = renderOnPhone(browser());
    expect(chosen(phone)).toEqual(["Week 2: 1 thing"]);

    await user.click(
      phone.getByRole("button", { name: "2026: 2 things. Show every day" }),
    );

    expect(chosen(phone)).toEqual(["7 Jan 2026: 1 thing"]);
  });

  it("starts on the latest day's week when that's in a past year", () => {
    render(browser({ latest: { day: "2025-03-16", entries: ["Latest"] } }));

    expect(chosen()).toEqual(["Week 11: 3 things"]);
  });

  it("moves to the day chosen", async () => {
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("8 Jan 2026: 0 things"));

    expect(chosen()).toEqual(["8 Jan 2026: 0 things"]);
  });

  it("moves to the week chosen, and to its days while its year is open", async () => {
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("Week 11: 3 things"));
    expect(chosen()).toEqual(["Week 11: 3 things"]);

    await user.click(mark("2025: 3 things. Show every day"));
    expect(chosen()).toEqual([
      "10 Mar 2025: 1 thing",
      "11 Mar 2025: 0 things",
      "12 Mar 2025: 2 things",
      "13 Mar 2025: 0 things",
      "14 Mar 2025: 0 things",
      "15 Mar 2025: 0 things",
      "16 Mar 2025: 0 things",
    ]);

    await user.click(mark("2025: 3 things. Show by week"));
    expect(chosen()).toEqual(["Week 11: 3 things"]);
  });
});

describe("the entries shown", () => {
  it("are replaced by those of the day chosen", async () => {
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("2 Jan 2026: 1 thing"));

    expect(await screen.findByText("Fetched")).toBeInTheDocument();
    expect(screen.queryByText("Latest")).toBeNull();
    expect(screen.getByRole("heading")).toHaveTextContent(/^Fri 2 Jan 2026$/);
  });

  it("say they're loading until they arrive", async () => {
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("2 Jan 2026: 1 thing"));

    expect(screen.getByRole("heading")).toHaveTextContent(/^Fri 2 Jan 2026$/);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    expect(screen.queryByText("No things")).toBeNull();
    expect(screen.queryByText("Latest")).toBeNull();
  });

  it("say so when a day has none", async () => {
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("8 Jan 2026: 0 things"));

    expect(await screen.findByText("No things")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["their file is missing", 404],
    ["they can't be served", 500],
  ])("say so when %s", async (_, status) => {
    fetchMock.mockReturnValue(respondWith(status));
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("2 Jan 2026: 1 thing"));

    expect(await screen.findByText("Couldn't load things")).toBeInTheDocument();
    expect(screen.queryByText("No things")).toBeNull();
  });
});

describe("the date heading", () => {
  const scrolledTo = vi.fn();
  const { innerHeight } = window;
  const headingAt = (top: number, bottom: number) =>
    vi
      .spyOn(HTMLHeadingElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ top, bottom } as DOMRect);

  beforeEach(() => {
    scrolledTo.mockReset();
    Element.prototype.scrollIntoView = function () {
      scrolledTo(this.textContent);
    };
  });
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["above", -1, 30],
    ["below", innerHeight - 30, innerHeight + 1],
  ])("is scrolled to when it's off the screen, %s", async (_, top, bottom) => {
    headingAt(top, bottom);
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("2 Jan 2026: 1 thing"));
    await screen.findByText("Fetched");

    expect(scrolledTo.mock.calls).toEqual([["Fri 2 Jan 2026"]]);
  });

  it("is scrolled to when a day has none", async () => {
    headingAt(-1, 30);
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("8 Jan 2026: 0 things"));
    await screen.findByText("No things");

    expect(scrolledTo.mock.calls).toEqual([["Thu 8 Jan 2026"]]);
  });

  it("is scrolled to when the day already chosen is chosen again", async () => {
    headingAt(-1, 30);
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("7 Jan 2026: 1 thing"));
    await user.click(mark("7 Jan 2026: 1 thing"));

    expect(scrolledTo).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["top", 0, 30],
    ["bottom", innerHeight - 30, innerHeight],
  ])(
    "leaves the page still when it's on the screen, at the %s",
    async (_, top, bottom) => {
      headingAt(top, bottom);
      const user = userEvent.setup();
      render(browser());

      await user.click(mark("2 Jan 2026: 1 thing"));
      await screen.findByText("Fetched");

      expect(scrolledTo).not.toHaveBeenCalled();
    },
  );

  it("leaves the page still when it opens", () => {
    headingAt(-1, 30);

    render(browser());

    expect(scrolledTo).not.toHaveBeenCalled();
  });

  const announced = () =>
    screen.getByRole("heading").closest("[aria-live='polite']");

  it("is announced as soon as a day is chosen, and its entries aren't read out", async () => {
    const { promise, resolve } = deferred();
    fetchMock.mockReturnValue(promise);
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("2 Jan 2026: 1 thing"));
    expect(announced()).toHaveTextContent("Fri 2 Jan 2026");

    resolve(await respondWith(200, ["Fetched"]));
    await screen.findByText("Fetched");
    expect(announced()).not.toHaveTextContent("Fetched");
    expect(screen.queryByRole("paragraph")).toBeNull();
  });

  it("is announced with the message when a day has none", async () => {
    const user = userEvent.setup();
    render(browser());

    await user.click(mark("8 Jan 2026: 0 things"));
    await screen.findByText("No things");

    expect(announced()).toHaveTextContent("No things");
  });
});
