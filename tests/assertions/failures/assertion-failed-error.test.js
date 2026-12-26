import { jutest } from "jutest-stable";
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

  s.describe("#message", s => {
    function messageFor(failure) {
      return new AssertionFailedError({ failure }).message;
    }

    s.test("names failed operator for comparison failures", t => {
      let failure = AssertionFailure.comparison({ operator: 'notSame', negated: true, actual: 1, expected: 1 });

      t.equal(messageFor(failure), 'notSame assertion failed');
    });

    s.test("reports missing error for error mismatch failures", t => {
      let failure = AssertionFailure.errorMismatch({ operator: 'throws', wasErrorThrown: false, actual: undefined, expected: TypeError });

      t.equal(messageFor(failure), 'throws assertion failed: no error was thrown');
    });

    s.test("reports mismatched error for error mismatch failures", t => {
      let failure = AssertionFailure.errorMismatch({ operator: 'rejects', wasErrorThrown: true, actual: new Error(), expected: TypeError });

      t.equal(messageFor(failure), 'rejects assertion failed: error did not match');
    });

    s.test("reports timeout for timeout failures", t => {
      let failure = AssertionFailure.timeout({ operator: 'passesEventually', timeout: 1000, lastError: new Error() });

      t.equal(messageFor(failure), 'passesEventually assertion timed out after 1000ms');
    });

    s.test("uses given message for message failures", t => {
      let failure = AssertionFailure.message({ operator: 'fail', message: 'not implemented' });

      t.equal(messageFor(failure), 'not implemented');
    });

    s.test("falls back to failed operator for message failures without message", t => {
      let failure = AssertionFailure.message({ operator: 'fail', message: undefined });

      t.equal(messageFor(failure), 'fail assertion failed');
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
