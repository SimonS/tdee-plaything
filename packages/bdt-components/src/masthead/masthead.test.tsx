import { render } from "@testing-library/react";
import { Masthead } from "./masthead";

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

  it("sets nothing on the spot when given no spot", () => {
    const { container } = render(<Masthead title="Films" />);
    const masthead = container.firstElementChild as HTMLElement;
    expect(masthead.style.getPropertyValue("--masthead-spot")).toBe("");
    expect(masthead.style.getPropertyValue("--masthead-on")).toBe("");
  });

  it("sets its section's spot and that spot's text colour", () => {
    const { container } = render(
      <Masthead title="Weigh ins" spot="weigh-ins" />,
    );
    const masthead = container.firstElementChild as HTMLElement;
    expect(masthead.style.getPropertyValue("--masthead-spot")).toBe(
      "var(--spot-weigh-ins)",
    );
    expect(masthead.style.getPropertyValue("--masthead-on")).toBe(
      "var(--spot-weigh-ins-on)",
    );
  });
});
