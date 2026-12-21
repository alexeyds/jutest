import { jutest } from "jutest";
import { describeValue } from "#assertions/failures/describe-value";

jutest.describe("describeValue", s => {
  s.test("describes primitives", t => {
    t.equal(describeValue(1), "1");
    t.equal(describeValue(-0), "-0");
    t.equal(describeValue(NaN), "NaN");
    t.equal(describeValue(null), "null");
    t.equal(describeValue(undefined), "undefined");
    t.equal(describeValue(Symbol("id")), "Symbol(id)");
  });

  s.test("quotes single line strings to distinguish them from other types", t => {
    t.equal(describeValue("1"), "'1'");
  });

  s.test("keeps multiline strings as is", t => {
    t.equal(describeValue("first line\nsecond line"), "first line\nsecond line");
  });

  s.test("puts each property on its own line", t => {
    t.equal(describeValue({ a: 1, b: [2] }), "{\n  a: 1,\n  b: [\n    2\n  ]\n}");
  });

  s.test("sorts object keys", t => {
    t.equal(describeValue({ b: 1, a: 2 }), describeValue({ a: 2, b: 1 }));
  });

  s.test("sorts map and set entries", t => {
    t.equal(describeValue(new Set([3, 1])), describeValue(new Set([1, 3])));
    t.equal(describeValue(new Map([['b', 1], ['a', 2]])), describeValue(new Map([['a', 2], ['b', 1]])));
  });

  s.test("describes values nested deeper than default inspect depth", t => {
    let description = describeValue({ first: { second: { third: { fourth: 'deep' } } } });

    t.includes(description, "fourth: 'deep'");
    t.excludes(description, "[Object]");
  });

  s.test("includes class names", t => {
    class User {
      name = 'John';
    }

    t.match(describeValue(new User()), /^User \{/);
  });

  s.test("describes circular references", t => {
    let user = { name: 'John' };
    user.self = user;

    t.includes(describeValue(user), "[Circular *1]");
  });

  s.test("truncates long arrays", t => {
    let description = describeValue(Array.from({ length: 150 }, (_, index) => index));

    t.includes(description, "... 50 more items");
  });

  s.test("does not include colors", t => {
    t.excludes(describeValue({ a: 1, b: 'text' }), "\u001b[");
  });
});
