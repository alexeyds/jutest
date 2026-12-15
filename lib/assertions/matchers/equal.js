import { ComparisonMatcher } from "#assertions/matcher-types/index";

export let equal = new ComparisonMatcher('equal', {
  compare: (actual, expected) => Object.is(actual, expected),
});

export let notEqual = equal.negate('notEqual');
