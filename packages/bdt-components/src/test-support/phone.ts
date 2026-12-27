import { render, within } from "@testing-library/react";
import type { ReactElement } from "react";

export const phoneBody = (ui: ReactElement): HTMLElement => {
  const frame = document.createElement("iframe");
  frame.width = "390";
  frame.height = "844";
  document.body.append(frame);
  const { body, head } = frame.contentDocument!;
  head.append(
    ...[...document.querySelectorAll("style")].map((style) =>
      style.cloneNode(true),
    ),
  );
  onTestFinished(() => frame.remove());
  render(ui, { container: body });
  return body;
};

export const renderOnPhone = (ui: ReactElement) => within(phoneBody(ui));
