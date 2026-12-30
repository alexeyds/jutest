import { jutest } from "jutest-stable";
import { equal, notEqual } from "#assertions/matchers/equal";
import { AssertionFailure } from "#assertions/failures/index";

jutest.describe("equal", s => {
  s.test("asserts actual is identical to expected", t => {
    t.equal(equal.run(1, 1).passed, true);
    t.equal(equal.run(NaN, NaN).passed, true);
    t.equal(equal.run(1, 2).passed, false);
    t.equal(equal.run({}, {}).passed, false);
  });

  s.test("returns comparison failure", t => {
    let { failure } = equal.run(1, 2);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'equal');
    t.equal(failure.negated, false);
    t.equal(failure.actual, 1);
    t.equal(failure.expected, 2);
  });
});

jutest.describe("notEqual", s => {
  s.test("asserts actual is not identical to expected", t => {
    t.equal(notEqual.run(1, 2).passed, true);
    t.equal(notEqual.run({}, {}).passed, true);
    t.equal(notEqual.run(1, 1).passed, false);
    t.equal(notEqual.run(NaN, NaN).passed, false);
  });

  s.test("returns comparison failure", t => {
    let { failure } = notEqual.run(1, 1);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'notEqual');
    t.equal(failure.negated, true);
    t.equal(failure.actual, 1);
    t.equal(failure.expected, 1);
  });
});
