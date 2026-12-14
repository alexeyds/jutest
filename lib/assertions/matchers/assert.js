import { ComparisonMatcher } from "#assertions/matcher-types";

export let assert = new ComparisonMatcher('assert', {
  compare: actual => actual,
  describe: actual => ({ actual, expected: true }),
});

export let refute = assert.negate('refute');
