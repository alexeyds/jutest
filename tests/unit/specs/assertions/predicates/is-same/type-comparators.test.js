import { jutest } from "jutest-stable";
import { ComparisonPair } from "#assertions/predicates/is-same/comparison-pair";
import {
  arrayComparator,
  dateComparator,
  regExpComparator,
  boxedPrimitiveComparator,
  errorComparator,
  mapComparator,
  setComparator,
  arrayBufferComparator,
  dataViewComparator,
  identityOnlyComparator,
  objectComparator,
  TYPE_COMPARATORS,
} from "#assertions/predicates/is-same/type-comparators";

function compare(comparator, actual, expected) {
  return comparator.compare(new ComparisonPair(actual, expected));
}

function withProperty(object, key, value) {
  object[key] = value;
  return object;
}

jutest.describe("arrayComparator", s => {
  s.test("returns true when arrays are structurally same", t => {
    t.equal(compare(arrayComparator, [1, { a: 1 }], [1, { a: 1 }]), true);
  });

  s.test("returns false when arrays have different length", t => {
    t.equal(compare(arrayComparator, [1], [1, 2]), false);
  });

  s.test("returns false when arrays have different elements", t => {
    t.equal(compare(arrayComparator, [1, 2], [1, 3]), false);
  });

  s.test("returns false when arrays have different properties", t => {
    t.equal(compare(arrayComparator, withProperty([1], 'a', 1), [1]), false);
  });
});

jutest.describe("dateComparator", s => {
  s.test("returns true when dates have same time", t => {
    t.equal(compare(dateComparator, new Date(0), new Date(0)), true);
  });

  s.test("returns true when both dates are invalid", t => {
    t.equal(compare(dateComparator, new Date(NaN), new Date(NaN)), true);
  });

  s.test("returns false when dates have different time", t => {
    t.equal(compare(dateComparator, new Date(0), new Date(1)), false);
  });

  s.test("returns false when dates have different properties", t => {
    t.equal(compare(dateComparator, withProperty(new Date(0), 'a', 1), new Date(0)), false);
  });
});

jutest.describe("regExpComparator", s => {
  s.test("returns true when regexps are same", t => {
    t.equal(compare(regExpComparator, /a/g, /a/g), true);
  });

  s.test("returns false when regexps have different source", t => {
    t.equal(compare(regExpComparator, /a/, /b/), false);
  });

  s.test("returns false when regexps have different flags", t => {
    t.equal(compare(regExpComparator, /a/g, /a/i), false);
  });

  s.test("returns false when regexps have different lastIndex", t => {
    let actual = /a/g;
    actual.lastIndex = 1;

    t.equal(compare(regExpComparator, actual, /a/g), false);
  });

  s.test("returns false when regexps have different properties", t => {
    t.equal(compare(regExpComparator, withProperty(/a/, 'a', 1), /a/), false);
  });
});

jutest.describe("boxedPrimitiveComparator", s => {
  s.test("returns true when boxed values are same", t => {
    t.equal(compare(boxedPrimitiveComparator, Object(1), Object(1)), true);
  });

  s.test("uses Object.is for boxed values", t => {
    t.equal(compare(boxedPrimitiveComparator, Object(NaN), Object(NaN)), true);
    t.equal(compare(boxedPrimitiveComparator, Object(0), Object(-0)), false);
  });

  s.test("returns false when boxed values are different", t => {
    t.equal(compare(boxedPrimitiveComparator, Object('a'), Object('b')), false);
  });

  s.test("returns false when boxed primitives have different properties", t => {
    t.equal(compare(boxedPrimitiveComparator, withProperty(Object(1), 'a', 1), Object(1)), false);
  });
});

jutest.describe("errorComparator", s => {
  s.test("returns true when errors are same", t => {
    t.equal(compare(errorComparator, new Error('a'), new Error('a')), true);
  });

  s.test("returns false when errors have different messages", t => {
    t.equal(compare(errorComparator, new Error('a'), new Error('b')), false);
  });

  s.test("returns false when errors have different names", t => {
    t.equal(compare(errorComparator, withProperty(new Error('a'), 'name', 'CustomError'), new Error('a')), false);
  });

  s.test("returns true when errors have structurally same causes", t => {
    let actual = new Error('a', { cause: { b: 1 } });
    let expected = new Error('a', { cause: { b: 1 } });

    t.equal(compare(errorComparator, actual, expected), true);
  });

  s.test("returns false when errors have different causes", t => {
    let actual = new Error('a', { cause: 1 });
    let expected = new Error('a', { cause: 2 });

    t.equal(compare(errorComparator, actual, expected), false);
  });

  s.test("returns false when only one error has undefined cause", t => {
    let actual = new Error('a', { cause: undefined });
    let expected = new Error('a');

    t.equal(compare(errorComparator, actual, expected), false);
  });

  s.test("returns false when aggregate errors have different errors", t => {
    let actual = new AggregateError([1], 'a');
    let expected = new AggregateError([2], 'a');

    t.equal(compare(errorComparator, actual, expected), false);
  });

  s.test("returns false when errors have different properties", t => {
    t.equal(compare(errorComparator, withProperty(new Error('a'), 'code', 1), new Error('a')), false);
  });
});

jutest.describe("mapComparator", s => {
  s.test("returns true when maps have same entries", t => {
    t.equal(compare(mapComparator, new Map([['a', { b: 1 }]]), new Map([['a', { b: 1 }]])), true);
  });

  s.test("returns false when maps have different size", t => {
    t.equal(compare(mapComparator, new Map([['a', 1]]), new Map()), false);
  });

  s.test("returns false when maps have different values for the same key", t => {
    t.equal(compare(mapComparator, new Map([['a', 1]]), new Map([['a', 2]])), false);
  });

  s.test("returns false when maps have different keys", t => {
    t.equal(compare(mapComparator, new Map([['a', 1]]), new Map([['b', 1]])), false);
  });

  s.test("returns true when object keys are structurally same", t => {
    t.equal(compare(mapComparator, new Map([[{ a: 1 }, 1]]), new Map([[{ a: 1 }, 1]])), true);
  });

  s.test("returns false when object keys are structurally different", t => {
    t.equal(compare(mapComparator, new Map([[{ a: 1 }, 1]]), new Map([[{ a: 2 }, 1]])), false);
  });

  s.test("returns false when object keys match but values are different", t => {
    t.equal(compare(mapComparator, new Map([[{ a: 1 }, 1]]), new Map([[{ a: 1 }, 2]])), false);
  });

  s.test("returns false when maps have different properties", t => {
    t.equal(compare(mapComparator, withProperty(new Map(), 'a', 1), new Map()), false);
  });
});

jutest.describe("setComparator", s => {
  s.test("returns true when sets have same values", t => {
    t.equal(compare(setComparator, new Set([1, 2]), new Set([2, 1])), true);
  });

  s.test("returns false when sets have different size", t => {
    t.equal(compare(setComparator, new Set([1]), new Set([1, 2])), false);
  });

  s.test("returns false when sets have different values", t => {
    t.equal(compare(setComparator, new Set([1]), new Set([2])), false);
  });

  s.test("returns true when object values are structurally same", t => {
    t.equal(compare(setComparator, new Set([{ a: 1 }]), new Set([{ a: 1 }])), true);
  });

  s.test("returns false when object values are structurally different", t => {
    t.equal(compare(setComparator, new Set([{ a: 1 }]), new Set([{ a: 2 }])), false);
  });

  s.test("matches each expected value only once", t => {
    let actual = new Set([{ a: 1 }, { a: 1 }]);
    let expected = new Set([{ a: 1 }, { a: 2 }]);

    t.equal(compare(setComparator, actual, expected), false);
  });

  s.test("returns false when sets have different properties", t => {
    t.equal(compare(setComparator, withProperty(new Set(), 'a', 1), new Set()), false);
  });
});

jutest.describe("arrayBufferComparator", s => {
  s.test("returns true when buffers have same bytes", t => {
    t.equal(compare(arrayBufferComparator, new Uint8Array([1, 2]).buffer, new Uint8Array([1, 2]).buffer), true);
  });

  s.test("returns false when buffers have different bytes", t => {
    t.equal(compare(arrayBufferComparator, new Uint8Array([1, 2]).buffer, new Uint8Array([1, 3]).buffer), false);
  });

  s.test("returns false when buffers have different length", t => {
    t.equal(compare(arrayBufferComparator, new Uint8Array([1]).buffer, new Uint8Array([1, 0]).buffer), false);
  });
});

jutest.describe("dataViewComparator", s => {
  s.test("returns true when views have same bytes", t => {
    let actual = new DataView(new Uint8Array([0, 1, 2]).buffer, 1, 2);
    let expected = new DataView(new Uint8Array([1, 2]).buffer);

    t.equal(compare(dataViewComparator, actual, expected), true);
  });

  s.test("returns false when views have different bytes", t => {
    let actual = new DataView(new Uint8Array([0, 1, 2]).buffer, 0, 2);
    let expected = new DataView(new Uint8Array([1, 2]).buffer);

    t.equal(compare(dataViewComparator, actual, expected), false);
  });
});

jutest.describe("identityOnlyComparator", s => {
  s.test("applies to identity-only types", t => {
    for (let value of [new WeakMap(), new WeakSet(), Promise.resolve(), new WeakRef({})]) {
      t.equal(identityOnlyComparator.appliesTo(new ComparisonPair(value, {})), true);
    }
  });

  s.test("returns false for different instances", t => {
    t.equal(compare(identityOnlyComparator, new WeakMap(), new WeakMap()), false);
  });
});

jutest.describe("objectComparator", s => {
  s.test("applies to any object", t => {
    t.equal(objectComparator.appliesTo(new ComparisonPair({}, {})), true);
  });

  s.test("returns true when objects are structurally same", t => {
    t.equal(compare(objectComparator, { a: 1 }, { a: 1 }), true);
  });

  s.test("returns false when objects are structurally different", t => {
    t.equal(compare(objectComparator, { a: 1 }, { a: 2 }), false);
  });
});

jutest.describe("TYPE_COMPARATORS", s => {
  s.test("ends with object comparator", t => {
    t.equal(TYPE_COMPARATORS.at(-1), objectComparator);
  });
});
