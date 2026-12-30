import { jutest } from "jutest-stable";
import { doesErrorMatch } from "#assertions/predicates/index";

jutest.describe("doesErrorMatch", s => {
  s.test("matches any error when expected is missing", t => {
    t.equal(doesErrorMatch(new Error()), true);
    t.equal(doesErrorMatch(undefined), true);
  });

  s.test("matches error message by substring", t => {
    t.equal(doesErrorMatch(new Error('wrong type'), 'wrong'), true);
    t.equal(doesErrorMatch(new Error('wrong type'), 'missing'), false);
  });

  s.test("does not match error name by string", t => {
    t.equal(doesErrorMatch(new TypeError('wrong type'), 'TypeError'), false);
  });

  s.test("matches thrown string by substring", t => {
    t.equal(doesErrorMatch('wrong type', 'wrong'), true);
    t.equal(doesErrorMatch('wrong type', 'missing'), false);
  });

  s.test("does not match string against non-error values", t => {
    t.equal(doesErrorMatch({ message: 'wrong type' }, 'wrong'), false);
  });

  s.test("matches error message by regexp", t => {
    t.equal(doesErrorMatch(new Error('wrong type'), /^wrong \w+$/), true);
    t.equal(doesErrorMatch(new Error('wrong type'), /missing/), false);
  });

  s.test("does not change regexp state", t => {
    let pattern = /wrong/g;

    t.equal(doesErrorMatch(new Error('wrong type'), pattern), true);
    t.equal(doesErrorMatch(new Error('wrong type'), pattern), true);
    t.equal(pattern.lastIndex, 0);
  });

  s.test("does not match error name by regexp", t => {
    t.equal(doesErrorMatch(new TypeError('wrong type'), /TypeError/), false);
  });

  s.test("matches thrown string by regexp", t => {
    t.equal(doesErrorMatch('wrong type', /^wrong/), true);
    t.equal(doesErrorMatch('wrong type', /missing/), false);
  });

  s.test("does not match regexp against non-error values", t => {
    t.equal(doesErrorMatch({ message: 'wrong type' }, /wrong/), false);
  });

  s.test("matches error by class", t => {
    t.equal(doesErrorMatch(new TypeError(), Error), true);
    t.equal(doesErrorMatch(new Error(), TypeError), false);
  });

  s.test("matches error by predicate", t => {
    let isWrongType = error => error.message === 'wrong type';

    t.equal(doesErrorMatch(new Error('wrong type'), isWrongType), true);
    t.equal(doesErrorMatch(new Error('other'), isWrongType), false);
  });

  s.test("matches error by non-arrow function predicate", t => {
    function isWrongType(error) {
      return error.message === 'wrong type';
    }

    t.equal(doesErrorMatch(new Error('wrong type'), isWrongType), true);
    t.equal(doesErrorMatch(new Error('other'), isWrongType), false);
  });

  s.test("matches error by identity", t => {
    let error = new Error('wrong type');

    t.equal(doesErrorMatch(error, error), true);
    t.equal(doesErrorMatch(error, new Error('wrong type')), false);
  });
});
