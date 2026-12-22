import { act, fireEvent, render } from "@testing-library/react";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { podcasts } from "../stores/podcasts";
import PodcastCalendar from "./podcasts";
import { colours } from "../tokens/tokens";
import { dayFills, heatmapFills, risingCounts } from "../test-support/heatmap";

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
    <PodcastCalendar aggregated={risingCounts(2022)} responsive={false} />,
  );

  expect(dayFills(container)).toEqual(
    heatmapFills(colours.spotPodcasts, colours.spotPodcastsDeep),
  );
});

it("renders nothing when there are no podcasts", () => {
  const { container } = render(
    <PodcastCalendar aggregated={[]} responsive={false} />,
  );

  expect(container).toBeEmptyDOMElement();
});
