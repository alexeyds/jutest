import { jutest } from "jutest";
import { AssertionFailedError, AssertionFailure } from "#assertions/failures";

jutest.describe("AssertionFailedError", s => {
  let failure = AssertionFailure.comparison({ operator: 'equal', actual: 1, expected: 2 });

  s.describe("constructor", s => {
    s.test("stores failure", t => {
      let error = new AssertionFailedError({ failure });

      t.equal(error.failure, failure);
    });
  });

  s.describe("::isAssertionFailedError", s => {
    s.test("recognizes assertion failed errors", t => {
      t.equal(AssertionFailedError.isAssertionFailedError(new AssertionFailedError({ failure })), true);
    });

    s.test("recognizes errors branded by another copy of the class", t => {
      let error = { [Symbol.for('jutest.AssertionFailedError')]: true };

      t.equal(AssertionFailedError.isAssertionFailedError(error), true);
    });

    s.test("does not recognize other values", t => {
      t.equal(AssertionFailedError.isAssertionFailedError(new Error()), false);
      t.equal(AssertionFailedError.isAssertionFailedError('error'), false);
      t.equal(AssertionFailedError.isAssertionFailedError(null), false);
      t.equal(AssertionFailedError.isAssertionFailedError(undefined), false);
    });

    s.test("does not expose brand as own property", t => {
      let error = new AssertionFailedError({ failure });

      t.equal(Object.getOwnPropertySymbols(error).length, 0);
    });
  });
});
