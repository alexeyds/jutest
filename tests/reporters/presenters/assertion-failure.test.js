import { jutest } from "jutest-stable";
import { AssertionFailedError, AssertionFailure, AssertionFailureSerializer } from "#assertions/failures/index";
import { presentAssertionFailure } from "#reporters/presenters/assertion-failure";

function presentFailure(failure) {
  let error = new AssertionFailedError({ failure });
  return presentAssertionFailure(AssertionFailureSerializer.serializeErrorWithFailure(error));
}

jutest.describe("presentAssertionFailure", s => {
  s.test("presents comparison", t => {
    let text = presentFailure(AssertionFailure.comparison({ operator: 'equal', actual: 1, expected: 2 }));
    t.includes(text, "expected: 2");
    t.includes(text, "got: 1");
    t.includes(text, "operator: equal");
  });

  s.test("presents negated comparison", t => {
    let text = presentFailure(AssertionFailure.comparison({ operator: 'notEqual', negated: true, actual: 1, expected: 1 }));
    t.includes(text, "expected: not 1");
    t.includes(text, "got: 1");
  });

  s.test("presents multiline values", t => {
    let text = presentFailure(AssertionFailure.comparison({ operator: 'same', actual: "a\nb", expected: "c\nd" }));
    t.match(text, /expected: c\n +d/);
    t.match(text, /got: a\n +b/);
  });

  s.test("presents mismatched error", t => {
    let text = presentFailure(AssertionFailure.errorMismatch({
      operator: 'throws',
      wasErrorThrown: true,
      actual: new TypeError("oops"),
      expected: /foo/,
    }));

    t.includes(text, "expected: /foo/");
    t.includes(text, "got: TypeError: oops");
    t.includes(text, "operator: throws");
  });

  s.test("presents missing error", t => {
    let failureDetails = { operator: 'throws', wasErrorThrown: false };

    t.includes(
      presentFailure(AssertionFailure.errorMismatch({ ...failureDetails, expected: /foo/ })),
      "expected /foo/, but no error was thrown"
    );
    t.includes(
      presentFailure(AssertionFailure.errorMismatch(failureDetails)),
      "expected an error, but no error was thrown"
    );
  });

  s.test("presents timeout with last error", t => {
    let failureDetails = { operator: 'passesEventually', timeout: 10 };

    t.equal(
      presentFailure(AssertionFailure.timeout(failureDetails)),
      "passesEventually assertion timed out after 10ms"
    );
    t.includes(
      presentFailure(AssertionFailure.timeout({ ...failureDetails, lastError: new Error("oops") })),
      "last error: Error: oops"
    );
  });

  s.test("presents custom message", t => {
    t.equal(presentFailure(AssertionFailure.message({ operator: 'fail', message: "not implemented" })), "not implemented");
  });
});
