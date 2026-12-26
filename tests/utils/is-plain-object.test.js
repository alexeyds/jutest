import { jutest } from "jutest-stable";
import { isPlainObject } from "#utils/is-plain-object";

jutest("isPlainObject", s => {
  s.test("is true for object literals", t => {
    t.equal(isPlainObject({ a: 1 }), true);
  });

  s.test("is true for objects without a prototype", t => {
    t.equal(isPlainObject(Object.create(null)), true);
  });

  s.test("is false for arrays and class instances", t => {
    class User {}

    t.equal(isPlainObject([]), false);
    t.equal(isPlainObject(new User()), false);
  });

  s.test("is false for null", t => {
    t.equal(isPlainObject(null), false);
  });

  s.test("is false for primitives and functions", t => {
    t.equal(isPlainObject("text"), false);
    t.equal(isPlainObject(undefined), false);
    t.equal(isPlainObject(() => {}), false);
  });
});
