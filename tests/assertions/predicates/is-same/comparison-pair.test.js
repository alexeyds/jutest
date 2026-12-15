import { jutest } from "jutest";
import { ComparisonPair } from "#assertions/predicates";

function compare(...args) {
  return new ComparisonPair(...args).compare();
}

jutest.describe("ComparisonPair", s => {
  s.describe("#compare", s => {
    s.test("compares primitives", t => {
      t.equal(compare(1, 1), true);
      t.equal(compare(1, 2), false);
    });

    s.test("uses Object.is", t => {
      t.equal(compare(NaN, NaN), true);
    });
  });
});
