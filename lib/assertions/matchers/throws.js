import { ErrorMatcher } from "#assertions/matcher-types/index";
import { doesErrorMatch } from "#assertions/predicates/index";

export let throws = new ErrorMatcher('throws', {
  match: doesErrorMatch,
});
