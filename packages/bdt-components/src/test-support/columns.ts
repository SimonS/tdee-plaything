export const columnCount = (grid: Element): number => {
  const { gridTemplateColumns } =
    grid.ownerDocument.defaultView!.getComputedStyle(grid);
  return Number(/^repeat\((\d+),/.exec(gridTemplateColumns)?.[1]);
};
