import { jutest } from "jutest-stable";
import { ComparisonPair } from "#assertions/predicates/is-same/comparison-pair";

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

    s.test("returns true when objects are structurally same", t => {
      t.equal(compare({ a: 1 }, { a: 1 }), true);
    });

    s.test("returns false when objects have different prototypes", t => {
      class Point {
        constructor(x, y) {
          this.x = x;
          this.y = y;
        }
      }

      t.equal(compare(new Point(1, 2), { x: 1, y: 2 }), false);
    });

    s.test("returns true when cyclic objects are structurally same", t => {
      let actual = { a: 1 };
      let expected = { a: 1 };
      actual.self = actual;
      expected.self = expected;

      t.equal(compare(actual, expected), true);
    });

    s.test("returns same result when pair is compared repeatedly", t => {
      let pair = new ComparisonPair({ a: 1 }, { a: 2 });

      t.equal(pair.compare(), false);
      t.equal(pair.compare(), false);
    });

    s.test("uses type comparators", t => {
      t.equal(compare(new Map([['a', 1]]), new Map([['a', 2]])), false);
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
