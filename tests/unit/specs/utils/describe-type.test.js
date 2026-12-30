import { jutest } from "jutest-stable";
import { describeType } from "#utils/describe-type";

jutest("describeType", s => {
  s.test("returns type of primitives and functions", t => {
    t.equal(describeType("text"), 'string');
    t.equal(describeType(undefined), 'undefined');
    t.equal(describeType(() => {}), 'function');
  });

  s.test("returns null for null", t => {
    t.equal(describeType(null), 'null');
  });

  s.test("returns class name for objects", t => {
    class User {}

    t.equal(describeType(new User()), 'User');
    t.equal(describeType([]), 'Array');
    t.equal(describeType({}), 'Object');
  });

  s.test("returns Object for objects without a constructor", t => {
    t.equal(describeType(Object.create(null)), 'Object');
  });
});
