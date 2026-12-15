import { act, fireEvent, render } from "@testing-library/react";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { films } from "../stores/films";
import FilmCalendar from "./films";
import { colours } from "../tokens/tokens";
import { asDomColour } from "../test-support/as-dom-colour";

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

it("fills days with entries in the films deep shade", () => {
  const { container } = render(
    <FilmCalendar
      aggregated={[{ day: "2022-01-01", value: 2 }]}
      responsive={false}
    />,
  );

  const fills = Array.from(container.querySelectorAll("rect")).map(
    (day) => day.style.fill,
  );
  expect(fills).toContain(asDomColour(colours.spotFilmsDeep));
});
