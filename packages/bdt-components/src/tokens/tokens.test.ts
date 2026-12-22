import css from "./tokens.css?raw";
import { colours, spotHex, type Spot } from "./tokens";
import Color from "colorjs.io";

const customProperties = new Map(
  (css.match(/--[\w-]+:[^;]+;/g) ?? []).map((declaration) => {
    const [name, value] = declaration.slice(0, -1).split(/:\s*/, 2);
    return [name, value!.trim()] as const;
  }),
);

const resolve = (value: string): string => {
  const reference = value.match(/^var\((--[\w-]+)\)$/);
  return reference ? resolve(customProperties.get(reference[1]) ?? "") : value;
};

const isColour = (value: string) =>
  /^(#[0-9a-f]{3,8}|rgba?\([^)]*\))$/i.test(value);

const toCustomProperty = (key: string) =>
  `--${key.replace(/([a-z])([A-Z0-9])/g, "$1-$2").toLowerCase()}`;

describe("tokens", () => {
  it.each(Object.entries(colours))(
    "tokens.css gives %s the same value as tokens.ts",
    (key, value) => {
      const property = customProperties.get(toCustomProperty(key));
      expect(property).toBeDefined();
      expect(resolve(property!).toLowerCase()).toBe(value.toLowerCase());
    },
  );

  it("tokens.ts mirrors every colour in tokens.css", () => {
    const cssColours = [...customProperties]
      .filter(([, value]) => isColour(resolve(value)))
      .map(([name]) => name)
      .sort();

    expect(cssColours).toEqual(
      Object.keys(colours).map(toCustomProperty).sort(),
    );
  });

  it.each<Spot>([
    "films",
    "podcasts",
    "activities",
    "weigh-ins",
    "spare-one",
    "spare-two",
  ])("spotHex gives %s the value of its spot in tokens.css", (spot) => {
    const property = customProperties.get(`--spot-${spot}`);
    expect(property).toBeDefined();
    expect(spotHex(spot).toLowerCase()).toBe(resolve(property!).toLowerCase());
  });
});

describe("palette contrast (WCAG)", () => {
  const contrastRatio = (a: string, b: string): number =>
    Color.contrast(a, b, "WCAG21");
  const colour = (key: string): string =>
    (colours as Record<string, string>)[key]!;
  const spots = Object.keys(colours).filter(
    (key) => key.startsWith("spot") && !/(Deep|On)$/.test(key),
  );

  it("has six spots", () => {
    expect(spots).toHaveLength(6);
  });

  it.each(spots)("text on %s passes 4.5:1", (spot) => {
    expect(
      contrastRatio(colour(`${spot}On`), colour(spot)),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(spots)("%sDeep passes 3:1 against the ground", (spot) => {
    expect(
      contrastRatio(colour(`${spot}Deep`), colours.ground),
    ).toBeGreaterThanOrEqual(3);
  });

  it("muted text passes 4.5:1 against the ground", () => {
    expect(contrastRatio(colours.muted, colours.ground)).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});
