import { jutest } from "jutest-stable";
import { throws } from "#assertions/matchers/throws";
import { AssertionFailure } from "#assertions/failures/index";

function throwing(error) {
  return () => { throw error; };
}

jutest.describe("throws", s => {
  s.test("asserts function throws matching error", t => {
    t.equal(throws.run(throwing(new TypeError('oops'))).passed, true);
    t.equal(throws.run(throwing(new TypeError('oops')), TypeError).passed, true);
    t.equal(throws.run(throwing(new TypeError('oops')), 'oops').passed, true);
    t.equal(throws.run(throwing(new TypeError('oops')), RangeError).passed, false);
    t.equal(throws.run(() => {}).passed, false);
  });

  s.test("returns error mismatch failure", t => {
    let error = new TypeError('oops');
    let { failure } = throws.run(throwing(error), RangeError);

    t.equal(failure.kind, AssertionFailure.Kinds.ErrorMismatch);
    t.equal(failure.operator, 'throws');
    t.equal(failure.wasErrorThrown, true);
    t.equal(failure.actual, error);
    t.equal(failure.expected, RangeError);
  });
});
