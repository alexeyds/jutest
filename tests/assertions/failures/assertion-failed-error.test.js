import { jutest } from "jutest";
import { AssertionFailedError, AssertionFailure } from "#assertions/failures/index";

jutest.describe("AssertionFailedError", s => {
  let failure = AssertionFailure.comparison({ operator: 'equal', actual: 1, expected: 2 });

  s.describe("constructor", s => {
    s.test("stores failure", t => {
      let error = new AssertionFailedError({ failure });
      t.equal(error.failure, failure);
    });

    s.test("sets error name", t => {
      t.equal(new AssertionFailedError({ failure }).name, 'AssertionFailedError');
    });
  });

  s.describe("::isAssertionFailedError", s => {
    s.test("recognizes assertion failed errors", t => {
      t.equal(AssertionFailedError.isAssertionFailedError(new AssertionFailedError({ failure })), true);
    });

    s.test("does not recognize other values", t => {
      t.equal(AssertionFailedError.isAssertionFailedError(new Error()), false);
      t.equal(AssertionFailedError.isAssertionFailedError('error'), false);
      t.equal(AssertionFailedError.isAssertionFailedError(null), false);
      t.equal(AssertionFailedError.isAssertionFailedError(undefined), false);
    });
  });
});
