import { jutest } from "jutest-stable";
import { ComparisonMatcher } from "#assertions/matcher-types/index";
import { AssertionFailure } from "#assertions/failures/index";

jutest.describe("ComparisonMatcher", s => {
  let equal = new ComparisonMatcher('equal', {
    compare: (actual, expected) => actual === expected,
  });

  s.describe("constructor", s => {
    s.test("initializes matcher", t => {
      t.equal(equal.name, 'equal');
      t.equal(equal.isAsync, false);
    });
  });

  s.describe("#run", s => {
    s.test("returns passed result", t => {
      let result = equal.run(1, 1);

      t.equal(result.passed, true);
      t.equal(result.failure, null);
    });

    s.test("returns failed result", t => {
      let result = equal.run(1, 2);
      let { failure } = result;

      t.equal(result.passed, false);
      t.equal(failure.operator, 'equal');
      t.equal(failure.negated, false);
      t.equal(failure.actual, 1);
      t.equal(failure.expected, 2);
      t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    });

    s.test("overwrites actual and expected using describe", t => {
      let matcher = new ComparisonMatcher('test', {
        compare: () => false,
        describe: () => ({ actual: 123, expected: 321 }),
      });

      let { failure }  = matcher.run();

      t.equal(failure.actual, 123);
      t.equal(failure.expected, 321);
    });
  });

  s.describe("#negate", s => {
    s.test("creates negated matcher", t => {
      let notEqual = equal.negate('notEqual');
      t.equal(notEqual.name, 'notEqual');
    });

    s.test("reverses #run behavior", t => {
      let notEqual = equal.negate('notEqual');
      let result = notEqual.run(1, 2);

      t.equal(result.passed, true);
    });

    s.test("makes matcher produce correct failures", t => {
      let notEqual = equal.negate('notEqual');
      let result = notEqual.run(1, 1);
      let { failure } = result;

      t.equal(result.passed, false);
      t.equal(failure.operator, 'notEqual');
      t.equal(failure.expected, 1);
      t.equal(failure.actual, 1);
      t.equal(failure.negated, true);
    });
  });
});
