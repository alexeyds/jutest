import { jutest } from "jutest-stable";
import { match, doesNotMatch } from "#assertions/matchers/match";
import { AssertionFailure, AssertionArgumentError } from "#assertions/failures/index";

jutest.describe("match", s => {
  s.test("asserts actual matches pattern", t => {
    t.equal(match.run('hello', /^h/).passed, true);
    t.equal(match.run('hello', /^b/).passed, false);
  });

  s.test("returns comparison failure", t => {
    let pattern = /^b/;
    let { failure } = match.run('hello', pattern);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'match');
    t.equal(failure.negated, false);
    t.equal(failure.actual, 'hello');
    t.equal(failure.expected, pattern);
  });
});

jutest.describe("doesNotMatch", s => {
  s.test("asserts actual does not match pattern", t => {
    t.equal(doesNotMatch.run('hello', /^b/).passed, true);
    t.equal(doesNotMatch.run('hello', /^h/).passed, false);
  });

  s.test("throws when actual is not a string", t => {
    t.throws(() => doesNotMatch.run(123, /^b/), AssertionArgumentError);
  });

  s.test("returns comparison failure", t => {
    let pattern = /^h/;
    let { failure } = doesNotMatch.run('hello', pattern);

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'doesNotMatch');
    t.equal(failure.negated, true);
    t.equal(failure.actual, 'hello');
    t.equal(failure.expected, pattern);
  });
});
