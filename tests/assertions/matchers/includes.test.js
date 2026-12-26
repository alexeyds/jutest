import { jutest } from "jutest-stable";
import { includes, excludes } from "#assertions/matchers/includes";
import { AssertionFailure, AssertionArgumentError } from "#assertions/failures/index";

jutest.describe("includes", s => {
  s.test("asserts actual includes expected", t => {
    t.equal(includes.run('hello', 'ell').passed, true);
    t.equal(includes.run([{ a: 1 }], { a: 1 }).passed, true);
    t.equal(includes.run('hello', 'bye').passed, false);
    t.equal(includes.run([{ a: 1 }], { a: 2 }).passed, false);
  });

  s.test("returns comparison failure", t => {
    let { failure } = includes.run('hello', 'bye');

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'includes');
    t.equal(failure.negated, false);
    t.equal(failure.actual, 'hello');
    t.equal(failure.expected, 'bye');
  });
});

jutest.describe("excludes", s => {
  s.test("asserts actual does not include expected", t => {
    t.equal(excludes.run('hello', 'bye').passed, true);
    t.equal(excludes.run([{ a: 1 }], { a: 2 }).passed, true);
    t.equal(excludes.run('hello', 'ell').passed, false);
    t.equal(excludes.run([{ a: 1 }], { a: 1 }).passed, false);
  });

  s.test("throws when actual cannot be searched", t => {
    t.throws(() => excludes.run(undefined, 1), AssertionArgumentError);
  });

  s.test("returns comparison failure", t => {
    let { failure } = excludes.run('hello', 'ell');

    t.equal(failure.kind, AssertionFailure.Kinds.Comparison);
    t.equal(failure.operator, 'excludes');
    t.equal(failure.negated, true);
    t.equal(failure.actual, 'hello');
    t.equal(failure.expected, 'ell');
  });
});
