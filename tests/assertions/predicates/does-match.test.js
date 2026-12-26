import { jutest } from "jutest-stable";
import { AssertionArgumentError } from "#assertions/failures/index";
import { doesMatch } from "#assertions/predicates/index";

jutest.describe("doesMatch", s => {
  s.test("matches string by regexp", t => {
    t.equal(doesMatch('hello world', /^hello \w+$/), true);
    t.equal(doesMatch('hello world', /missing/), false);
  });

  s.test("does not change regexp state", t => {
    let pattern = /a/g;

    t.equal(doesMatch('a', pattern), true);
    t.equal(doesMatch('a', pattern), true);
    t.equal(pattern.lastIndex, 0);
  });

  s.test("throws when pattern is not a regexp", t => {
    t.throws(() => doesMatch('a.b', null), AssertionArgumentError);
    t.throws(() => doesMatch('a.b', null), /Expected a RegExp pattern, got null/);
  });

  s.test("suggests other assertions when pattern is a string", t => {
    t.throws(() => doesMatch('a.b', 'a.b'), AssertionArgumentError);
    t.throws(() => doesMatch('a.b', 'a.b'), /Use `includes`\/`excludes`/);
  });

  s.test("throws when actual is not a string", t => {
    t.throws(() => doesMatch(undefined, /undefined/), AssertionArgumentError);
    t.throws(() => doesMatch(123, /1/), AssertionArgumentError);
  });
});
