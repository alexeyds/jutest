import { jutest } from "jutest-stable";
import { PairsInProgress } from "#assertions/predicates/is-same/pairs-in-progress";

jutest.describe("PairsInProgress", s => {
  let actual = {};
  let expected = {};

  s.describe("#has", s => {
    s.test("returns false when pair was not added", t => {
      let pairsInProgress = new PairsInProgress();

      t.equal(pairsInProgress.has(actual, expected), false);
    });

    s.test("returns true when pair was added", t => {
      let pairsInProgress = new PairsInProgress();
      pairsInProgress.add(actual, expected);

      t.equal(pairsInProgress.has(actual, expected), true);
    });

    s.test("returns false when only actual was added with another expected", t => {
      let pairsInProgress = new PairsInProgress();
      pairsInProgress.add(actual, {});

      t.equal(pairsInProgress.has(actual, expected), false);
    });

    s.test("returns false when pair was added in reverse order", t => {
      let pairsInProgress = new PairsInProgress();
      pairsInProgress.add(expected, actual);

      t.equal(pairsInProgress.has(actual, expected), false);
    });
  });

  s.describe("#delete", s => {
    s.test("removes pair", t => {
      let pairsInProgress = new PairsInProgress();
      pairsInProgress.add(actual, expected);
      pairsInProgress.delete(actual, expected);

      t.equal(pairsInProgress.has(actual, expected), false);
    });

    s.test("keeps other pairs with the same actual", t => {
      let otherExpected = {};
      let pairsInProgress = new PairsInProgress();
      pairsInProgress.add(actual, expected);
      pairsInProgress.add(actual, otherExpected);
      pairsInProgress.delete(actual, expected);

      t.equal(pairsInProgress.has(actual, otherExpected), true);
    });
  });
});
