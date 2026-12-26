import { jutest } from "jutest-stable";
import { isPlainObject } from "#utils/is-plain-object";

jutest.describe("isPlainObject", s => {
  s.test("is true for object literals", t => {
    t.equal(isPlainObject({}), true);
    t.equal(isPlainObject({ a: 1 }), true);
  });

  s.test("is true for objects without prototype", t => {
    t.equal(isPlainObject(Object.create(null)), true);
  });

  s.test("is false for class instances", t => {
    class MyClass {}

    for (let value of [new MyClass(), new Map(), new Date(), []]) {
      t.equal(isPlainObject(value), false);
    }
  });

  s.test("is false for non-objects", t => {
    for (let value of [null, undefined, "string", 1, true, () => {}]) {
      t.equal(isPlainObject(value), false);
    }
  });
});
