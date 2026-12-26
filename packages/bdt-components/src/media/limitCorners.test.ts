import { limitCorners } from "./limitCorners";

describe("limitCorners", () => {
  it("adds a point within reach of each end of a long side", () => {
    expect(
      limitCorners(
        [
          [10, 20],
          [110, 20],
          [110, 220],
        ],
        20,
      ),
    ).toEqual([
      [10, 20],
      [30, 20],
      [90, 20],
      [110, 20],
      [110, 40],
      [110, 200],
      [110, 220],
    ]);
  });

  it("leaves a side alone when its ends' reaches meet", () => {
    const side: [number, number][] = [
      [0, 0],
      [40, 0],
    ];
    expect(limitCorners(side, 20)).toEqual(side);
  });
});
