import { jutest } from "jutest-stable";
import { assert, refute } from "#assertions/matchers/assert";
import { AssertionFailure } from "#assertions/failures/index";

jutest.describe("assert", s => {
  s.test("asserts actual is truthy", t => {
    t.equal(assert.run(true).passed, true);
    t.equal(assert.run(1).passed, true);
    t.equal(assert.run(false).passed, false);
    t.equal(assert.run(0).passed, false);
  });

  s.test("returns comparison failure", t => {
    let { failure } = assert.run(0);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'assert');
    t.equal(failure.negated, false);
    t.equal(failure.actual, 0);
    t.equal(failure.expected, true);
  });
});

jutest.describe("refute", s => {
  s.test("asserts actual is falsy", t => {
    t.equal(refute.run(false).passed, true);
    t.equal(refute.run(0).passed, true);
    t.equal(refute.run(true).passed, false);
    t.equal(refute.run(1).passed, false);
  });

  s.test("returns comparison failure", t => {
    let { failure } = refute.run(1);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'refute');
    t.equal(failure.negated, true);
    t.equal(failure.actual, 1);
    t.equal(failure.expected, true);
  });
});
