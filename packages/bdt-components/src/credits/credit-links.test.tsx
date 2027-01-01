import { render, screen, within } from "@testing-library/react";
import { colours } from "../tokens/tokens";
import { CreditLinks } from "./credit-links";
import "../tokens/tokens.css";

const links = [
  { name: "Boats", address: "/boats/" },
  { name: "Locks", address: "/locks/" },
];

describe("CreditLinks", () => {
  it("links to each page in the order given, in a landmark of its own", () => {
    render(<CreditLinks label="Canals" links={links} />);

    const nav = screen.getByRole("navigation", { name: "Canals" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Boats", "/boats/"],
      ["Locks", "/locks/"],
    ]);
  });

  it("gives each link a target a thumb can hit", () => {
    render(<CreditLinks label="Canals" links={links} />);

    for (const link of screen.getAllByRole("link"))
      expect(link).toHaveStyle({ minHeight: "44px" });
  });

  it("marks only a link that has a spot with its square", () => {
    render(
      <CreditLinks
        label="Canals"
        links={[
          { name: "Walks", address: "/walks/", spot: "activities" },
          ...links,
        ]}
      />,
    );

    const squareIn = (name: string) =>
      screen.getByRole("link", { name }).querySelector("[aria-hidden=true]");
    expect(squareIn("Walks")).toHaveStyle({
      backgroundColor: colours.spotActivities,
      height: "10px",
      width: "10px",
    });
    expect(squareIn("Boats")).toBeNull();
  });
});
