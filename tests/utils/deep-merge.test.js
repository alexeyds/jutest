import { jutest } from "jutest-stable";
import { deepMerge } from "#utils/deep-merge";

jutest.describe("deepMerge", s => {
  s.test("merges keys, preferring source values", t => {
    t.same(deepMerge({ a: 1, b: 2 }, { b: 3, c: 4 }), { a: 1, b: 3, c: 4 });
  });

  s.test("merges nested plain objects", t => {
    t.same(deepMerge({ user: { name: "John", age: 20 } }, { user: { age: 30 } }), { user: { name: "John", age: 30 } });
  });

  s.test("replaces values that are not plain objects", t => {
    t.same(deepMerge({ list: [1, 2] }, { list: [3] }), { list: [3] });
  });

  s.test("does not modify given objects", t => {
    let target = { user: { name: "John" } };
    let source = { user: { age: 30 } };

    deepMerge(target, source);

    t.same(target, { user: { name: "John" } });
    t.same(source, { user: { age: 30 } });
  });
});
