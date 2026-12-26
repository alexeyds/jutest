import { jutest } from "jutest-stable";
import { same, notSame } from "#assertions/matchers/same";
import { AssertionFailure } from "#assertions/failures/index";

jutest.describe("same", s => {
  s.test("asserts actual is structurally same as expected", t => {
    t.equal(same.run(1, 1).passed, true);
    t.equal(same.run({ a: [1] }, { a: [1] }).passed, true);
    t.equal(same.run(1, 2).passed, false);
    t.equal(same.run({ a: [1] }, { a: [2] }).passed, false);
  });

  s.test("returns comparison failure", t => {
    let actual = { a: 1 };
    let expected = { a: 2 };
    let { failure } = same.run(actual, expected);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'same');
    t.equal(failure.negated, false);
    t.equal(failure.actual, actual);
    t.equal(failure.expected, expected);
  });
});

jutest.describe("notSame", s => {
  s.test("asserts actual is not structurally same as expected", t => {
    t.equal(notSame.run(1, 2).passed, true);
    t.equal(notSame.run({ a: [1] }, { a: [2] }).passed, true);
    t.equal(notSame.run(1, 1).passed, false);
    t.equal(notSame.run({ a: [1] }, { a: [1] }).passed, false);
  });

  s.test("returns comparison failure", t => {
    let actual = { a: 1 };
    let expected = { a: 1 };
    let { failure } = notSame.run(actual, expected);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'notSame');
    t.equal(failure.negated, true);
    t.equal(failure.actual, actual);
    t.equal(failure.expected, expected);
  });
});
