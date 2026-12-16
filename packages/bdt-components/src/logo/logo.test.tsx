import { getByText, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import Logo from "./logo";
import { solid } from "./logo.module.css";

const setClock = (time: string) =>
  vi.setSystemTime(new Date(`2026-12-13T${time}:00`));

const renderAt = (time: string) => {
  setClock(time);
  render(<Logo />);
};

const solidWords = (root: HTMLElement = document.body) =>
  ["Breakfast", "Dinner", "Tea"].filter((word) =>
    getByText(root, word).classList.contains(solid),
  );

describe("Logo", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["00:30", "Tea"],
    ["04:59", "Tea"],
    ["05:00", "Breakfast"],
    ["07:40", "Breakfast"],
    ["10:59", "Breakfast"],
    ["11:00", "Dinner"],
    ["13:05", "Dinner"],
    ["16:59", "Dinner"],
    ["17:00", "Tea"],
    ["18:30", "Tea"],
    ["23:59", "Tea"],
  ])("at %s fills in %s alone", (time, meal) => {
    renderAt(time);

    expect(solidWords()).toEqual([meal]);
  });

  it("leaves every meal outlined in the server render", () => {
    setClock("07:40");
    const server = document.createElement("div");
    server.innerHTML = renderToString(<Logo />);

    expect(solidWords(server)).toEqual([]);
  });

  it.each(["07:40", "13:05", "18:30"])(
    "is named Breakfast Dinner Tea at %s",
    (time) => {
      renderAt(time);

      expect(
        screen.getByRole("link", { name: "Breakfast Dinner Tea" }),
      ).toBeInTheDocument();
    },
  );

  it("links to the homepage", () => {
    renderAt("07:40");

    expect(screen.getByRole("link")).toHaveAttribute("href", "/");
  });
});
