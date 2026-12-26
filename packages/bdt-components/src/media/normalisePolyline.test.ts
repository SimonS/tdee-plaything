import { normalisePolyline } from "./normalisePolyline";
import type { LatLng } from "./decodePolyline";

const square = { width: 100, height: 100 };

const rounded = (points: [number, number][]) =>
  points.map((point) => point.map((n) => Number(n.toFixed(2))));

describe("normalisePolyline", () => {
  it("gives no points for an empty route", () => {
    expect(normalisePolyline([], square)).toEqual([]);
  });

  it("centres a single point", () => {
    expect(
      normalisePolyline([[51.5, -0.1]], { width: 300, height: 260 }),
    ).toEqual([[150, 130]]);
  });

  it("centres a route with one longitude, with north at the top", () => {
    const route: LatLng[] = [
      [0, 0],
      [1, 0],
    ];
    expect(rounded(normalisePolyline(route, square))).toEqual([
      [50, 100],
      [50, 0],
    ]);
  });

  it("centres a wide route vertically", () => {
    const route: LatLng[] = [
      [-0.5, 0],
      [0.5, 2],
    ];
    expect(rounded(normalisePolyline(route, square))).toEqual([
      [0, 75],
      [100, 25],
    ]);
  });

  it("narrows longitude by latitude: at 60°N, 2° across is as far as 1° up", () => {
    const route: LatLng[] = [
      [59, 0],
      [61, 2],
    ];
    expect(rounded(normalisePolyline(route, square))).toEqual([
      [25, 100],
      [75, 0],
    ]);
  });

  it("fits whichever side of an oblong is tighter", () => {
    const diagonal: LatLng[] = [
      [-1, 0],
      [1, 2],
    ];
    expect(
      rounded(normalisePolyline(diagonal, { width: 300, height: 200 })),
    ).toEqual([
      [50, 200],
      [250, 0],
    ]);
    expect(
      rounded(normalisePolyline(diagonal, { width: 200, height: 300 })),
    ).toEqual([
      [0, 250],
      [200, 50],
    ]);
  });
});
