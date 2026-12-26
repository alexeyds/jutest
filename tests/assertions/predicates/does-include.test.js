import { jutest } from "jutest-stable";
import { AssertionArgumentError } from "#assertions/failures/index";
import { doesInclude } from "#assertions/predicates/index";

jutest.describe("doesInclude", s => {
  s.test("matches substring in string", t => {
    t.equal(doesInclude('hello world', 'world'), true);
    t.equal(doesInclude('hello world', 'missing'), false);
  });

  s.test("throws when searching for non-string in string", t => {
    t.throws(() => doesInclude('a1', 1), AssertionArgumentError);
  });

  s.test("matches array element by structure", t => {
    t.equal(doesInclude([1, { a: 1 }], { a: 1 }), true);
    t.equal(doesInclude([1, { a: 1 }], { a: 2 }), false);
  });

  s.test("uses Object.is for elements", t => {
    t.equal(doesInclude([NaN], NaN), true);
    t.equal(doesInclude([0], -0), false);
  });

  s.test("matches typed array element", t => {
    t.equal(doesInclude(new Uint8Array([1, 2]), 2), true);
    t.equal(doesInclude(new Uint8Array([1, 2]), 3), false);
  });

  s.test("matches set value by structure", t => {
    t.equal(doesInclude(new Set([{ a: 1 }]), { a: 1 }), true);
    t.equal(doesInclude(new Set([{ a: 1 }]), { a: 2 }), false);
  });

  s.test("matches iterable value", t => {
    function* values() {
      yield 1;
      yield 2;
    }

    t.equal(doesInclude(values(), 2), true);
    t.equal(doesInclude(values(), 3), false);
  });

  s.test("matches map entry by structure", t => {
    let map = new Map([['a', { b: 1 }]]);

    t.equal(doesInclude(map, ['a', { b: 1 }]), true);
    t.equal(doesInclude(map, ['a', { b: 2 }]), false);
    t.equal(doesInclude(map, ['b', { b: 1 }]), false);
  });

  s.test("throws when searching for non-entry in map", t => {
    t.throws(() => doesInclude(new Map([['a', 1]]), 'a'), AssertionArgumentError);
    t.throws(() => doesInclude(new Map([['a', 1]]), ['a']), AssertionArgumentError);
  });

  s.test("matches subset of plain object properties", t => {
    t.equal(doesInclude({ a: 1, b: { c: 1 } }, { b: { c: 1 } }), true);
    t.equal(doesInclude({ a: 1, b: { c: 1 } }, { b: { c: 2 } }), false);
    t.equal(doesInclude({ a: 1 }, { a: 1, b: 2 }), false);
  });

  s.test("distinguishes missing properties from undefined values", t => {
    t.equal(doesInclude({}, { a: undefined }), false);
  });

  s.test("matches symbol properties", t => {
    let key = Symbol('key');

    t.equal(doesInclude({ [key]: 1 }, { [key]: 1 }), true);
    t.equal(doesInclude({ [key]: 1 }, { [key]: 2 }), false);
  });

  s.test("throws when searching for non-plain object in plain object", t => {
    t.throws(() => doesInclude({ a: 1 }, 'a'), AssertionArgumentError);
  });

  s.test("throws when actual cannot be searched", t => {
    class Point {}

    t.throws(() => doesInclude(undefined, 1), AssertionArgumentError);
    t.throws(() => doesInclude(null, 1), AssertionArgumentError);
    t.throws(() => doesInclude(1, 1), AssertionArgumentError);
    t.throws(() => doesInclude(new Point(), {}), 'got Point');
  });
});
