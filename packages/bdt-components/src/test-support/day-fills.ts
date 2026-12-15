export const dayFills = (container: HTMLElement): string[] =>
  Array.from(container.querySelectorAll("rect"))
    .map((day) => day.style.fill)
    .filter((fill) => fill !== "");
