import { ComparisonMatcher } from "#assertions/matcher-types/index";

export let assert = new ComparisonMatcher('assert', {
  compare: actual => actual,
  describe: actual => ({ actual, expected: true }),
});

export let refute = assert.negate('refute');
