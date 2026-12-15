import { act, fireEvent, render } from "@testing-library/react";
import { respondWith, stubFetch } from "../test-support/stub-fetch";
import { podcasts } from "../stores/podcasts";
import PodcastCalendar from "./podcasts";
import { colours } from "../tokens/tokens";
import { asDomColour } from "../test-support/as-dom-colour";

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

it("fills days with entries in the podcasts deep shade", () => {
  const { container } = render(
    <PodcastCalendar
      aggregated={[{ day: "2022-01-01", value: 2 }]}
      responsive={false}
    />,
  );

  const fills = Array.from(container.querySelectorAll("rect")).map(
    (day) => day.style.fill,
  );
  expect(fills).toContain(asDomColour(colours.spotPodcastsDeep));
});
