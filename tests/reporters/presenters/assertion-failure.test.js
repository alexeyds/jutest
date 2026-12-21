import { jutest } from "jutest";
import { AssertionFailedError, AssertionFailure, AssertionFailureSerializer } from "#assertions/failures/index";
import { presentAssertionFailure } from "#reporters/presenters/assertion-failure";

function presentFailure(failure) {
  let error = new AssertionFailedError({ failure });
  return presentAssertionFailure(AssertionFailureSerializer.serializeErrorWithFailure(error));
}

jutest.describe("presentAssertionFailure", s => {
  s.test("presents comparison", t => {
    let text = presentFailure(AssertionFailure.comparison({ operator: 'equal', actual: 1, expected: 2 }));
    t.equal(text, "expected: 2\n     got: 1\n\n(operator: equal)");
  });

  s.test("presents negated comparison", t => {
    let text = presentFailure(AssertionFailure.comparison({ operator: 'notEqual', negated: true, actual: 1, expected: 1 }));
    t.equal(text, "expected: not 1\n     got: 1\n\n(operator: notEqual)");
  });

  s.test("aligns multiline values", t => {
    let text = presentFailure(AssertionFailure.comparison({ operator: 'same', actual: "a\nb", expected: "c\nd" }));
    t.equal(text, "expected: c\n          d\n     got: a\n          b\n\n(operator: same)");
  });

  s.test("presents mismatched error", t => {
    let text = presentFailure(AssertionFailure.errorMismatch({
      operator: 'throws',
      wasErrorThrown: true,
      actual: new TypeError("oops"),
      expected: /foo/,
    }));

    t.equal(text, "expected: /foo/\n     got: TypeError: oops\n\n(operator: throws)");
  });

  s.test("presents missing error", t => {
    let failureDetails = { operator: 'throws', wasErrorThrown: false };

    t.equal(
      presentFailure(AssertionFailure.errorMismatch({ ...failureDetails, expected: /foo/ })),
      "expected /foo/, but no error was thrown\n\n(operator: throws)"
    );
    t.equal(
      presentFailure(AssertionFailure.errorMismatch(failureDetails)),
      "expected an error, but no error was thrown\n\n(operator: throws)"
    );
  });

  s.test("presents timeout with last error", t => {
    let failureDetails = { operator: 'passesEventually', timeout: 10 };

    t.equal(
      presentFailure(AssertionFailure.timeout(failureDetails)),
      "passesEventually assertion timed out after 10ms"
    );
    t.equal(
      presentFailure(AssertionFailure.timeout({ ...failureDetails, lastError: new Error("oops") })),
      "passesEventually assertion timed out after 10ms\n\nlast error: Error: oops"
    );
  });

  s.test("presents custom message", t => {
    t.equal(presentFailure(AssertionFailure.message({ operator: 'fail', message: "not implemented" })), "not implemented");
  });
});
