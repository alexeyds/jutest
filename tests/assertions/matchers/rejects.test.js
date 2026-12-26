import { jutest } from "jutest-stable";
import { rejects } from "#assertions/matchers/rejects";
import { AssertionFailure } from "#assertions/failures/index";

jutest.describe("rejects", s => {
  s.test("asserts promise rejects with matching error", async t => {
    t.equal((await rejects.run(Promise.reject(new TypeError('oops')))).passed, true);
    t.equal((await rejects.run(Promise.reject(new TypeError('oops')), TypeError)).passed, true);
    t.equal((await rejects.run(Promise.reject(new TypeError('oops')), 'oops')).passed, true);
    t.equal((await rejects.run(Promise.reject(new TypeError('oops')), RangeError)).passed, false);
    t.equal((await rejects.run(Promise.resolve())).passed, false);
  });

  s.test("returns error mismatch failure", async t => {
    let error = new TypeError('oops');
    let { failure } = await rejects.run(Promise.reject(error), RangeError);

    t.equal(failure.kind, AssertionFailure.Kinds.ErrorMismatch);
    t.equal(failure.operator, 'rejects');
    t.equal(failure.wasErrorThrown, true);
    t.equal(failure.actual, error);
    t.equal(failure.expected, RangeError);
  });
});
