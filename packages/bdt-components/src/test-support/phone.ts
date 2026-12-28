import { render, within } from "@testing-library/react";
import type { ReactElement } from "react";

export const phoneBody = (ui: ReactElement, width = 390): HTMLElement => {
  const frame = document.createElement("iframe");
  frame.width = String(width);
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

export const renderOnPhone = (ui: ReactElement, width?: number) =>
  within(phoneBody(ui, width));
