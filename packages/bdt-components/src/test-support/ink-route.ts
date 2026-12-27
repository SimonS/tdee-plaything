export const drawnLine = (root: Element): number[][] =>
  root
    .querySelector("path")!
    .getAttribute("d")!
    .slice(1)
    .split("L")
    .map((point) => point.split(" ").map(Number));

export const drawnBlots = (root: Element): number[][] =>
  [...root.querySelectorAll("circle")].map((blot) => [
    Number(blot.getAttribute("cx")),
    Number(blot.getAttribute("cy")),
  ]);

export const strokeWidths = (root: Element): string[] =>
  [...root.querySelectorAll("path")].map(
    (path) =>
      path.ownerDocument.defaultView!.getComputedStyle(path).strokeWidth,
  );
