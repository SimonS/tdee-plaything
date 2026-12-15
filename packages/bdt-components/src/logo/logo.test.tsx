import { render, screen } from "@testing-library/react";
import Logo from "./logo";
import { solid } from "./logo.module.css";

const renderAt = (time: string) => {
  vi.setSystemTime(new Date(`2026-12-13T${time}:00`));
  render(<Logo />);
};

describe("Logo", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fills in breakfast at 07:40", () => {
    renderAt("07:40");

    expect(screen.getByText("Breakfast")).toHaveClass(solid);
    expect(screen.getByText("Dinner")).not.toHaveClass(solid);
    expect(screen.getByText("Tea")).not.toHaveClass(solid);
  });

  it("fills in dinner at 13:05", () => {
    renderAt("13:05");

    expect(screen.getByText("Breakfast")).not.toHaveClass(solid);
    expect(screen.getByText("Dinner")).toHaveClass(solid);
    expect(screen.getByText("Tea")).not.toHaveClass(solid);
  });

  it("fills in tea at 18:30", () => {
    renderAt("18:30");

    expect(screen.getByText("Breakfast")).not.toHaveClass(solid);
    expect(screen.getByText("Dinner")).not.toHaveClass(solid);
    expect(screen.getByText("Tea")).toHaveClass(solid);
  });

  it.each([
    ["00:30", "Breakfast"],
    ["10:59", "Breakfast"],
    ["11:00", "Dinner"],
    ["16:59", "Dinner"],
    ["17:00", "Tea"],
    ["23:59", "Tea"],
  ])("at %s fills in %s", (time, meal) => {
    renderAt(time);

    expect(screen.getByText(meal)).toHaveClass(solid);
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
