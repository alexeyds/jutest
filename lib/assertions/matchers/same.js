import { ComparisonMatcher } from "#assertions/matcher-types/index";
import { isSame } from "#assertions/predicates/index";

export let same = new ComparisonMatcher('same', {
  compare: isSame,
});

export let notSame = same.negate('notSame');
