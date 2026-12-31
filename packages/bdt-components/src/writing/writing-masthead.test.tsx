import { render, screen } from "@testing-library/react";
import { WritingMasthead } from "./writing-masthead";

describe("WritingMasthead", () => {
  it("titles the page, then links to its Subjects", () => {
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
    const link = screen.getByRole("link", { name: "Boats" });
    expect(title.compareDocumentPosition(link)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
