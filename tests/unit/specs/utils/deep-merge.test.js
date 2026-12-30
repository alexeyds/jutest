import { jutest } from "jutest-stable";
import { deepMerge } from "#utils/deep-merge";

jutest("deepMerge", s => {
  s.test("combines keys of both objects", t => {
    t.same(deepMerge({ a: 1 }, { b: 2 }), { a: 1, b: 2 });
  });

  s.test("prefers source values", t => {
    t.same(deepMerge({ a: 1 }, { a: 2 }), { a: 2 });
  });

  s.test("merges nested objects on any level", t => {
    let target = { user: { name: "John", address: { city: "Paris" } } };
    let source = { user: { address: { street: "Main" } } };

    t.same(deepMerge(target, source), { user: { name: "John", address: { city: "Paris", street: "Main" } } });
  });

  s.test("replaces arrays instead of merging them", t => {
    t.same(deepMerge({ items: [1, 2] }, { items: [3] }), { items: [3] });
  });

  s.test("keeps class instances from source as is", t => {
    let createdAt = new Date(0);
    let result = deepMerge({ createdAt: { year: 1970 } }, { createdAt });

    t.equal(result.createdAt, createdAt);
  });

  s.test("replaces objects with null and undefined", t => {
    t.same(deepMerge({ a: { b: 1 }, c: { d: 1 } }, { a: null, c: undefined }), { a: null, c: undefined });
  });

  s.test("doesn't change its arguments", t => {
    let target = { user: { name: "John" } };
    let source = { user: { age: 30 } };

    deepMerge(target, source);

    t.same(target, { user: { name: "John" } });
    t.same(source, { user: { age: 30 } });
  });
});
