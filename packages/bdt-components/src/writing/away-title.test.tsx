import { render, screen } from "@testing-library/react";
import { AwayTitle } from "./away-title";

describe("AwayTitle", () => {
  it("links the title to the other site, and says so", () => {
    render(
      <AwayTitle address="https://example.com/sheds">Tidy sheds</AwayTitle>,
    );

    expect(
      screen.getByRole("link", { name: "Tidy sheds (on another site)" }),
    ).toHaveAttribute("href", "https://example.com/sheds");
  });

  it("links a title of one word", () => {
    render(<AwayTitle address="https://example.com/sheds">Sheds</AwayTitle>);

    expect(
      screen.getByRole("link", { name: "Sheds (on another site)" }),
    ).toBeInTheDocument();
  });

  it.each([
    ["How to tidy sheds", "sheds"],
    ["Sheds", "Sheds"],
  ])(
    "keeps the arrow on the same line as the last word of “%s”",
    (title, last) => {
      render(
        <AwayTitle address="https://example.com/sheds">{title}</AwayTitle>,
      );

      const together = screen.getByText("(on another site)").parentElement!;
      expect(together.querySelector("svg")).not.toBeNull();
      expect(together.firstChild).toHaveTextContent(new RegExp(`^${last}$`));
      expect(together).toHaveStyle({ whiteSpace: "nowrap" });
    },
  );
});
