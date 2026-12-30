import { countsOf, groupBy, groupInOrder } from "./collections";

test("groupBy groups by key", () => {
  const data = [
    { a: "1", val: "foo" },
    { a: "2", val: "foo" },
    { a: "1", val: "bar" },
  ];

  const result = groupBy(data, "a");

  expect(result["1"]).toHaveLength(2);
});

test("groupBy handles non-string keys", () => {
  const data = [
    { a: {}, val: "foo" },
    { a: {}, val: "foo2" },
    { a: "2", val: "foo" },
    { a: "1", val: "bar" },
  ];

  const result = groupBy(data, "a");

  expect(result).toStrictEqual({
    "1": [{ a: "1", val: "bar" }],
    "2": [{ a: "2", val: "foo" }],
  });
});

test("countsOf counts each day's entries", () => {
  expect(
    countsOf([
      { day: "2020-01-01", entries: ["foo", "bar"] },
      { day: "2020-01-02", entries: ["foo"] },
    ]),
  ).toEqual([
    { day: "2020-01-01", value: 2 },
    { day: "2020-01-02", value: 1 },
  ]);
});

test("groupInOrder groups by key, in the order each key first appears", () => {
  const words = ["pea", "bean", "plum", "apple", "beet"];

  expect(groupInOrder(words, (word) => word[0]!)).toEqual([
    { key: "p", items: ["pea", "plum"] },
    { key: "b", items: ["bean", "beet"] },
    { key: "a", items: ["apple"] },
  ]);
});
