import { render, screen, within } from "@testing-library/react";
import { SubjectLinks } from "./subject-links";
import "../tokens/tokens.css";

const subjects = [
  { name: "Boats", slug: "boats", address: "/writing/subjects/boats/" },
  { name: "Locks", slug: "locks", address: "/writing/subjects/locks/" },
];

describe("SubjectLinks", () => {
  it("links to each Subject in the order given, in a landmark of its own", () => {
    render(<SubjectLinks subjects={subjects} />);

    const nav = screen.getByRole("navigation", { name: "Subjects" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Boats", "/writing/subjects/boats/"],
      ["Locks", "/writing/subjects/locks/"],
    ]);
  });

  it("gives each link a target a thumb can hit", () => {
    render(<SubjectLinks subjects={subjects} />);

    for (const link of screen.getAllByRole("link"))
      expect(link).toHaveStyle({ minHeight: "44px" });
  });
});
