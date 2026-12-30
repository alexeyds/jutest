import { jutest } from "jutest-stable";
import { ErrorMatcher } from "#assertions/matcher-types/index";
import { AssertionFailure, AssertionArgumentError } from "#assertions/failures/index";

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

    s.test("throws argument error if subject is not a function", t => {
      let matcher = new ErrorMatcher('test', { match: () => true });

      t.throws(() => matcher.run(1), AssertionArgumentError);
      t.throws(() => matcher.run(1), "Expected a function to call, got number");
      t.throws(() => matcher.run(Promise.resolve()), "Expected a function to call, got Promise");
    });

    s.test("returns passed result for matching rejection when async", async t => {
      let result = await rejects.run(Promise.reject(new TypeError()), TypeError);

      t.equal(result.passed, true);
      t.equal(result.failure, null);
    });

    s.test("calls function and matches its rejection when async", async t => {
      let error = new TypeError();
      let passedResult = await rejects.run(async () => { throw error; }, TypeError);
      let failedResult = await rejects.run(async () => { throw error; }, RangeError);

      t.equal(passedResult.passed, true);
      t.equal(failedResult.passed, false);
      t.equal(failedResult.failure.actual, error);
    });

    s.test("treats errors thrown synchronously by function as rejections when async", async t => {
      let result = await rejects.run(throwing(new TypeError()), TypeError);
      t.equal(result.passed, true);
    });

    s.test("returns failed result for function that does not reject when async", async t => {
      let { passed, failure } = await rejects.run(async () => {}, TypeError);

      t.equal(passed, false);
      t.equal(failure.wasErrorThrown, false);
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
