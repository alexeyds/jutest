import { jutest } from "jutest-stable";
import { fail } from "#assertions/matchers/fail";
import { AssertionFailure } from "#assertions/failures/index";

jutest.describe("fail", s => {
  s.test("always fails", t => {
    t.equal(fail.run().passed, false);
    t.equal(fail.run('reason').passed, false);
  });

  s.test("returns message failure", t => {
    let { failure } = fail.run('reason');

    t.equal(failure.kind, AssertionFailure.Kinds.Message);
    t.equal(failure.operator, 'fail');
    t.equal(failure.message, 'reason');
  });
});
