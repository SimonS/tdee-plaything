import { render } from "@testing-library/react";
import { Credits } from "./credits";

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
});
