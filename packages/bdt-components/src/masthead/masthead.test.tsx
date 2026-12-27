import { render, screen } from "@testing-library/react";
import { colours } from "../tokens/tokens";
import { Masthead } from "./masthead";
import "../tokens/tokens.css";

describe("Masthead", () => {
  it("puts the title in the page's only heading at level one", () => {
    const { getAllByRole } = render(<Masthead title="Films" />);
    const headings = getAllByRole("heading");
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Films");
    expect(headings[0]?.tagName).toBe("H1");
  });

  it("holds only its heading when given no lede or figure", () => {
    const { container } = render(<Masthead title="Films" />);
    const masthead = container.firstElementChild as HTMLElement;
    expect(masthead.children).toHaveLength(1);
    expect(masthead.firstElementChild?.tagName).toBe("H1");
  });

  it("renders a lede on its own", () => {
    const { container, getByText } = render(
      <Masthead title="Weigh ins" lede={<p>Down a little this week</p>} />,
    );
    expect(getByText("Down a little this week")).toBeInTheDocument();
    expect(container.querySelector("header > div")?.children).toHaveLength(1);
  });

  it("renders a figure on its own", () => {
    const { container, getByText } = render(
      <Masthead title="Weigh ins" figure={<span>82.4 kg</span>} />,
    );
    expect(getByText("82.4 kg")).toBeInTheDocument();
    expect(container.querySelector("header > div")?.children).toHaveLength(1);
  });

  it("stays on the ground when given no spot", () => {
    render(<Masthead title="Films" />);

    expect(getComputedStyle(screen.getByRole("banner")).backgroundColor).toBe(
      "rgba(0, 0, 0, 0)",
    );
  });

  it("sets its section's spot and that spot's text colour", () => {
    render(<Masthead title="Weigh ins" spot="weigh-ins" />);

    expect(screen.getByRole("banner")).toHaveStyle({
      backgroundColor: colours.spotWeighIns,
      color: colours.spotWeighInsOn,
    });
  });
});
