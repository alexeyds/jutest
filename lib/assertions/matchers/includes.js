import { ComparisonMatcher } from "#assertions/matcher-types/index";
import { doesInclude } from "#assertions/predicates/index";

export let includes = new ComparisonMatcher('includes', {
  compare: doesInclude,
});

export let excludes = includes.negate('excludes');
