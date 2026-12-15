import { jutest } from "jutest";
import { ComparisonPair } from "#assertions/predicates";

function compare(...args) {
  return new ComparisonPair(...args).compare();
}

function compareProperties(...args) {
  return new ComparisonPair(...args).compareProperties();
}

jutest.describe("ComparisonPair", s => {
  s.describe("#compare", s => {
    s.test("returns true when primitives are equal", t => {
      t.equal(compare(1, 1), true);
    });

    s.test("returns false when primitives are different", t => {
      t.equal(compare(1, 2), false);
    });

    s.test("uses Object.is", t => {
      t.equal(compare(NaN, NaN), true);
    });
  });

  s.describe("#compareProperties", s => {
    s.test("returns true when objects are structurally same", t => {
      t.equal(compareProperties({ a: 1, b: 2 }, { a: 1, b: 2 }), true);
    });

    s.test("returns false when objects have different number of properties", t => {
      t.equal(compareProperties({ a: 1 }, { a: 1, b: 1 }), false);
    });

    s.test("returns false when objects are structurally different", t => {
      t.equal(compareProperties({ a: 1, b: 1 }, { a: 1, b: 2 }), false);
    });

    s.test("uses #compare to compare values", t => {
      t.equal(compareProperties({ a: NaN }, { a: NaN }), true);
    });

    s.test("returns false when symbol properties are different", t => {
      let key = Symbol('key');

      t.equal(compareProperties({ [key]: 1 }, { [key]: 2 }), false);
    });

    s.test("distinguishes missing properties from undefined values", t => {
      t.equal(compareProperties({ a: undefined }, { b: undefined }), false);
    });

    s.test("ignores non-enumerable properties", t => {
      let actual = Object.defineProperty({}, 'hidden', { value: 1 });
      let expected = Object.defineProperty({}, 'hidden', { value: 2 });

      t.equal(compareProperties(actual, expected), true);
    });
  });
});
