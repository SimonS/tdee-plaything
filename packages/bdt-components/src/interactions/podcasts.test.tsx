import { act, fireEvent, render } from "@testing-library/react";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { podcasts } from "../stores/podcasts";
import PodcastCalendar from "./podcasts";
import { colours } from "../tokens/tokens";
import { heatSteps } from "../visualisations/calendar";
import { asDomColour } from "../test-support/as-dom-colour";
import { dayFills } from "../test-support/day-fills";

const fetchMock = stubFetch();

beforeEach(() =>
  fetchMock.mockReturnValue(respondWith(200, [{ title: "Podcast #1" }])),
);

it("renders the interaction", () => {
  const { container } = render(
    <PodcastCalendar
      aggregated={[{ day: "2022-01-01", value: 2 }]}
      responsive={false}
    />,
  );

  expect(container).toHaveTextContent("Jun");
});

it("loads the clicked day's podcasts and selects that day", async () => {
  const { container } = render(
    <PodcastCalendar
      aggregated={[{ day: "2022-01-01", value: 2 }]}
      responsive={false}
    />,
  );

  const firstDate = container.querySelector("g rect");
  if (!firstDate) throw new Error("no day drawn");
  await act(async () => {
    fireEvent.click(firstDate);
  });

  expect(fetchMock).toHaveBeenCalledWith("/podcasts/day/2022-01-01.json");
  expect(podcasts.get()).toMatchObject({
    selected: "2022-01-01",
    status: "loaded",
    entries: [{ title: "Podcast #1" }],
  });
});

it("shades days in the podcasts heat steps", () => {
  const { container } = render(
    <PodcastCalendar
      aggregated={[1, 2, 3, 4, 5].map((value) => ({
        day: `2022-01-0${value}`,
        value,
      }))}
      responsive={false}
    />,
  );

  expect(new Set(dayFills(container))).toEqual(
    new Set(
      [
        colours.wash,
        ...heatSteps(colours.spotPodcasts, colours.spotPodcastsDeep),
      ].map(asDomColour),
    ),
  );
});
