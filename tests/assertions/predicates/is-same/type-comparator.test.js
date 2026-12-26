import sinon from "sinon";
import { jutest } from "jutest-stable";
import { TypeComparator } from "#assertions/predicates/is-same/type-comparator";
import { ComparisonPair } from "#assertions/predicates/is-same/comparison-pair";

jutest.describe("TypeComparator", s => {
  let arrayComparator = new TypeComparator('Array', {
    isType: Array.isArray,
    compare: pair => pair.actual.length === pair.expected.length,
  });

  s.describe("constructor", s => {
    s.test("initializes comparator", t => {
      t.equal(arrayComparator.name, 'Array');
    });
  });

  s.describe("#appliesTo", s => {
    s.test("returns true when both values are of the type", t => {
      t.equal(arrayComparator.appliesTo(new ComparisonPair([], [])), true);
    });

    s.test("returns true when only actual is of the type", t => {
      t.equal(arrayComparator.appliesTo(new ComparisonPair([], {})), true);
    });

    s.test("returns true when only expected is of the type", t => {
      t.equal(arrayComparator.appliesTo(new ComparisonPair({}, [])), true);
    });

    s.test("returns false when neither value is of the type", t => {
      t.equal(arrayComparator.appliesTo(new ComparisonPair({}, {})), false);
    });
  });

  s.describe("#compare", s => {
    s.test("returns true when values are of the type and compare passes", t => {
      t.equal(arrayComparator.compare(new ComparisonPair([1], [2])), true);
    });

    s.test("returns false when values are of the type and compare fails", t => {
      t.equal(arrayComparator.compare(new ComparisonPair([1], [])), false);
    });

    s.test("returns false when only one value is of the type", t => {
      let compare = sinon.stub().returns(true);
      let comparator = new TypeComparator('Array', { isType: Array.isArray, compare });

      t.equal(comparator.compare(new ComparisonPair([], {})), false);
      t.assert(compare.notCalled);
    });

    s.test("passes pair to compare", t => {
      let compare = sinon.stub().returns(true);
      let comparator = new TypeComparator('Array', { isType: Array.isArray, compare });
      let pair = new ComparisonPair([], []);
      comparator.compare(pair);

      t.assert(compare.calledOnceWithExactly(pair));
    });
  });
});
