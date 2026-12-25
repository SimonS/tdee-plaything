import { render, screen } from "@testing-library/react";
import { Credits } from "./credits";
import { colours } from "../tokens/tokens";
import "../tokens/tokens.css";

describe("Credits", () => {
  it("joins its items with a middle dot", () => {
    const { container } = render(
      <Credits items={["Watched", "Quentin Tarantino"]} />,
    );
    expect(container).toHaveTextContent(/^Watched · Quentin Tarantino$/);
  });

  it("keeps elements as they are", () => {
    const { getByRole } = render(
      <Credits
        items={[
          "Listened",
          <a key="show" href="/ep">
            The Show
          </a>,
        ]}
      />,
    );
    expect(getByRole("link", { name: "The Show" })).toHaveAttribute(
      "href",
      "/ep",
    );
  });

  it("leaves out empty items", () => {
    const { container } = render(
      <Credits items={["Run", undefined, false, null, "", "5.00 km"]} />,
    );
    expect(container).toHaveTextContent(/^Run · 5.00 km$/);
  });

  it("starts with the spot's square, hidden from assistive technology", () => {
    render(<Credits spot="films" items={["Watched", "4 stars"]} />);
    const line = screen.getByRole("paragraph");

    expect(line).toHaveTextContent(/^Watched · 4 stars$/);
    expect(line.firstElementChild).toHaveStyle({
      backgroundColor: colours.spotFilms,
      width: "10px",
      height: "10px",
    });
    expect(line.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("has no square without a spot", () => {
    render(<Credits items={["Watched"]} />);

    expect(screen.getByRole("paragraph").firstElementChild).toBeNull();
  });
});
