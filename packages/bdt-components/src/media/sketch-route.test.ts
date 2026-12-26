import { SKETCH_HEIGHT, SKETCH_WIDTH, sketchRoute } from "./sketch-route";

const encodeNumber = (value: number): string => {
  let rest = value < 0 ? ~(value << 1) : value << 1;
  let encoded = "";
  while (rest >= 0x20) {
    encoded += String.fromCharCode((0x20 | (rest & 0x1f)) + 63);
    rest >>= 5;
  }
  return encoded + String.fromCharCode(rest + 63);
};

const encode = (points: [number, number][]): string => {
  let [lat, lng] = [0, 0];
  return points
    .map(([nextLat, nextLng]) => {
      const step = encodeNumber(nextLat - lat) + encodeNumber(nextLng - lng);
      [lat, lng] = [nextLat, nextLng];
      return step;
    })
    .join("");
};

const corner = encode([
  [0, 0],
  [2600, 0],
  [2600, 3000],
]);

describe("sketchRoute", () => {
  it("draws from the route's start to its end, filling the sketch", () => {
    const { line } = sketchRoute(corner);

    expect(line[0]).toEqual([expect.closeTo(0), expect.closeTo(SKETCH_HEIGHT)]);
    expect(line.at(-1)).toEqual([
      expect.closeTo(SKETCH_WIDTH),
      expect.closeTo(0),
    ]);
  });

  it("rounds the corners off", () => {
    const { line } = sketchRoute(corner);

    const nearest = Math.min(...line.map(([x, y]) => Math.hypot(x, y)));
    expect(line.length).toBeGreaterThan(20);
    expect(nearest).toBeGreaterThan(5);
  });

  it.each([
    ["at its start", 0],
    ["just short of its start", 100],
  ])("draws an out-and-back that ends %s at its full length", (_, end) => {
    const { line } = sketchRoute(
      encode([
        [0, 0],
        [0, 3000],
        [0, end],
      ]),
    );
    const xs = line.map(([x]) => x);

    expect(Math.min(...xs)).toBeCloseTo(0);
    expect(Math.max(...xs)).toBeGreaterThan(SKETCH_WIDTH * 0.95);
  });

  it("leaves out wobbles too small to see at the sketch's size", () => {
    const straight = encode([
      [0, 0],
      [0, 3000],
    ]);
    const wobbly = encode([
      [0, 0],
      [10, 1500],
      [0, 3000],
    ]);

    expect(sketchRoute(wobbly).line).toHaveLength(
      sketchRoute(straight).line.length,
    );
  });

  it.each([
    ["top", corner, 0],
    [
      "bottom",
      encode([
        [2600, 0],
        [0, 0],
        [0, 3000],
      ]),
      SKETCH_HEIGHT,
    ],
  ])(
    "blots the start, then a turn at the %s where the line passes closest",
    (_, route, turnY) => {
      const { line, blots } = sketchRoute(route);
      const fromTurn = ([x, y]: [number, number]) => Math.hypot(x, y - turnY);

      expect(blots).toHaveLength(2);
      expect(blots[0]).toBe(line[0]);
      expect(line).toContain(blots[1]);
      expect(fromTurn(blots[1]!)).toBeCloseTo(Math.min(...line.map(fromTurn)));
    },
  );

  it("blots no more than three turns, well apart", () => {
    const zigzag = encode([
      [0, 0],
      [2600, 100],
      [0, 700],
      [100, 760],
      [2600, 1400],
      [0, 2100],
      [2600, 3000],
    ]);
    const { blots } = sketchRoute(zigzag);

    expect(blots).toHaveLength(4);
    for (const [i, [x, y]] of blots.entries())
      for (const [otherX, otherY] of blots.slice(i + 1))
        expect(Math.hypot(x - otherX, y - otherY)).toBeGreaterThan(40);
  });
});
