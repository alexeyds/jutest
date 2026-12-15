import { jutest } from "jutest";
import { ErrorMatcher } from "#assertions/matcher-types/index";
import { AssertionFailure } from "#assertions/failures/index";

function throwing(error) {
  return () => { throw error; };
}

jutest.describe("ErrorMatcher", s => {
  let isInstanceOf = (error, expected) => error instanceof expected;
  let throws = new ErrorMatcher('throws', { match: isInstanceOf });
  let rejects = ErrorMatcher.async('rejects', { match: isInstanceOf });

  s.describe("constructor", s => {
    s.test("initializes sync matcher by default", t => {
      t.equal(throws.name, 'throws');
      t.equal(throws.isAsync, false);
    });

    s.test("initializes async matcher with async factory", t => {
      t.equal(rejects.name, 'rejects');
      t.equal(rejects.isAsync, true);
    });
  });

  s.describe("#run", s => {
    s.test("returns passed result", t => {
      let result = throws.run(throwing(new TypeError()), TypeError);

      t.equal(result.passed, true);
      t.equal(result.failure, null);
    });

    s.test("treats truthy match results as passed", t => {
      let matcher = new ErrorMatcher('test', { match: () => 'yes' });
      t.equal(matcher.run(throwing(new Error())).passed, true);
    });

    s.test("returns failed result when thrown error does not match", t => {
      let error = new Error('unexpected');
      let result = throws.run(throwing(error), TypeError);
      let { failure } = result;

      t.equal(result.passed, false);
      t.equal(failure.kind, AssertionFailure.Kinds.ErrorMismatch);
      t.equal(failure.operator, 'throws');
      t.equal(failure.wasErrorThrown, true);
      t.equal(failure.actual, error);
      t.equal(failure.expected, TypeError);
    });

    s.test("returns failed result when no error was thrown", t => {
      let matcher = new ErrorMatcher('test', { match: null });
      let result = matcher.run(() => {}, TypeError);
      let { failure } = result;

      t.equal(result.passed, false);
      t.equal(failure.wasErrorThrown, false);
      t.equal(failure.actual, undefined);
      t.equal(failure.expected, TypeError);
    });

    s.test("returns passed result for matching rejection when async", async t => {
      let result = await rejects.run(Promise.reject(new TypeError()), TypeError);

      t.equal(result.passed, true);
      t.equal(result.failure, null);
    });

    s.test("returns failed result for resolved promise when async", async t => {
      let result = await rejects.run(Promise.resolve(), TypeError);
      let { failure } = result;

      t.equal(result.passed, false);
      t.equal(failure.operator, 'rejects');
      t.equal(failure.wasErrorThrown, false);
    });
  });
});
