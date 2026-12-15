import { ComparisonMatcher } from "#assertions/matcher-types/index";
import { doesMatch } from "#assertions/predicates/index";

export let match = new ComparisonMatcher('match', {
  compare: doesMatch,
});

export let doesNotMatch = match.negate('doesNotMatch');
