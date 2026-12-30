import { jutest } from "jutest-stable";
import * as assertions from "jutest/assertions";

jutest.describe("jutest/assertions", s => {
  s.test("exports tools for building custom assertions", t => {
    t.same(Object.keys(assertions).sort(), [
      'AssertionArgumentError',
      'AssertionFailedError',
      'AssertionFailure',
      'ComparisonMatcher',
      'ErrorMatcher',
      'predicates',
    ]);
  });

  s.test("exports predicates as a module", t => {
    t.same(Object.keys(assertions.predicates).sort(), ['doesErrorMatch', 'doesInclude', 'doesMatch', 'isSame']);
  });
});
