import css from "./tokens.css?raw";
import { colours } from "./tokens";

const customProperties = new Map(
  (css.match(/--[\w-]+:[^;]+;/g) ?? []).map((declaration) => {
    const [name, value] = declaration.slice(0, -1).split(/:\s*/, 2);
    return [name, value.trim()] as const;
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
});
