export const columnCount = (grid: Element): number => {
  const { gridTemplateColumns } =
    grid.ownerDocument.defaultView!.getComputedStyle(grid);
  const repeated = /^repeat\((\d+),/.exec(gridTemplateColumns);
  return repeated
    ? Number(repeated[1])
    : gridTemplateColumns.replace(/\([^)]*\)/g, "").split(" ").length;
};
