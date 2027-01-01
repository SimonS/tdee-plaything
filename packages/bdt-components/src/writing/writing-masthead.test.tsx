import { render, screen } from "@testing-library/react";
import { WritingMasthead } from "./writing-masthead";

describe("WritingMasthead", () => {
  it("titles the page, then links to its Subjects and all Tags", () => {
    render(
      <WritingMasthead
        title="Diary"
        subjects={[
          {
            name: "Boats",
            slug: "boats",
            address: "/writing/subjects/boats/",
          },
        ]}
      />,
    );

    const title = screen.getByRole("heading", { level: 1, name: "Diary" });
    const links = screen.getAllByRole("link");
    expect(
      links.map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Boats", "/writing/subjects/boats/"],
      ["All tags", "/tags/"],
    ]);
    expect(title.compareDocumentPosition(links[0]!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
