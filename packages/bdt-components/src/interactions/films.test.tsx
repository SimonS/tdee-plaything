import { act, fireEvent, render } from "@testing-library/react";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { films } from "../stores/films";
import FilmCalendar from "./films";
import { colours } from "../tokens/tokens";
import { dayFills, heatmapFills, risingCounts } from "../test-support/heatmap";

const fetchMock = stubFetch();

beforeEach(() =>
  fetchMock.mockReturnValue(respondWith(200, [{ title: "Film #1" }])),
);

it("renders the interaction", () => {
  const { container } = render(
    <FilmCalendar
      aggregated={[{ day: "2022-01-01", value: 2 }]}
      responsive={false}
    />,
  );

  expect(container).toHaveTextContent("Jun");
});

it("loads the clicked day's films and selects that day", async () => {
  const { container } = render(
    <FilmCalendar
      aggregated={[{ day: "2022-01-01", value: 2 }]}
      responsive={false}
    />,
  );

  const firstDate = container.querySelector("g rect");
  if (!firstDate) throw new Error("no day drawn");
  await act(async () => {
    fireEvent.click(firstDate);
  });

  expect(fetchMock).toHaveBeenCalledWith("/films/day/2022-01-01.json");
  expect(films.get()).toMatchObject({
    selected: "2022-01-01",
    status: "loaded",
    entries: [{ title: "Film #1" }],
  });
});

it("selects a clicked day with no films", async () => {
  const { container } = render(
    <FilmCalendar
      aggregated={[{ day: "2023-01-02", value: 2 }]}
      responsive={false}
    />,
  );

  const emptyDay = container.querySelector("g rect");
  if (!emptyDay) throw new Error("no day drawn");
  await act(async () => {
    fireEvent.click(emptyDay);
  });

  expect(fetchMock).toHaveBeenCalledWith("/films/day/2023-01-01.json");
  expect(films.get()).toMatchObject({ selected: "2023-01-01" });
});

it("shades days in the films heat steps", () => {
  const { container } = render(
    <FilmCalendar aggregated={risingCounts(2022)} responsive={false} />,
  );

  expect(dayFills(container)).toEqual(
    heatmapFills(colours.spotFilms, colours.spotFilmsDeep),
  );
});

it("renders nothing when there are no films", () => {
  const { container } = render(
    <FilmCalendar aggregated={[]} responsive={false} />,
  );

  expect(container).toBeEmptyDOMElement();
});

it("spans the years from the first day with films to the last", () => {
  const { container } = render(
    <FilmCalendar
      aggregated={[
        { day: "2021-03-01", value: 1 },
        { day: "2022-03-01", value: 1 },
      ]}
      responsive={false}
    />,
  );

  expect(container).toHaveTextContent("2021");
  expect(container).toHaveTextContent("2022");
});
